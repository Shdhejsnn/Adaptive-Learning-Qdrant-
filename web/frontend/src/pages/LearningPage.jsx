import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { getExplanation, getCachedExplanation, getConceptStatus, getReflection, getChapters, getSubjects, getStudentContext, chatWithTeacher } from "../services/api";
import { cleanMarkdown } from "../utils/markdownCleaner";
import { downloadExplanationAsPDF } from "../utils/pdfGenerator";
import StatusBadge from "../components/StatusBadge";
import ConfidenceIndicator from "../components/ConfidenceIndicator";
import LoadingSpinner from "../components/LoadingSpinner";

export default function LearningPage() {
  const { subject, concept } = useParams();
  const navigate = useNavigate();
  const [explanation, setExplanation] = useState("");
  const [reflection, setReflection] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [customQuestion, setCustomQuestion] = useState("");
  const [showAskQuestion, setShowAskQuestion] = useState(false);
  const [chatResponse, setChatResponse] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  const [conceptInfo, setConceptInfo] = useState(null);
  const [subjectInfo, setSubjectInfo] = useState(null);
  const explanationRef = useRef(null);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const conceptStatus = getConceptStatus(reflection, concept);

  useEffect(() => {
    loadInitialData();
  }, [subject, concept]);

  async function loadInitialData() {
    try {
      const context = getStudentContext();
      if (!context) {
        navigate("/setup");
        return;
      }

      const [chaptersData, subjectsData, refData, cachedData] = await Promise.allSettled([
        getChapters(context.class_number, subject),
        getSubjects(context.class_number),
        getReflection().catch(err => null),
        getCachedExplanation(subject, concept).catch(err => null)
      ]);

      if (chaptersData.status === "fulfilled" && chaptersData.value) {
        const foundConcept = chaptersData.value.chapters?.find(c => c.id === concept);
        setConceptInfo(foundConcept);
      }

      if (subjectsData.status === "fulfilled" && subjectsData.value) {
        const subj = subjectsData.value.subjects?.find(s => s.id === subject);
        setSubjectInfo(subj);
      }

      if (refData.status === "fulfilled" && refData.value) {
        setReflection(refData.value);
      }

      if (cachedData.status === "fulfilled" && cachedData.value && cachedData.value.explanation) {
        setExplanation(cleanMarkdown(cachedData.value.explanation));
      }
    } catch (err) {
      console.error("Failed to load initial data:", err);
    }
  }

  async function startLearning(questionOverride = null, keepExisting = false) {
    setLoading(true);
    setError("");
    if (!keepExisting) {
      setExplanation("");
    }
    setShowAskQuestion(false);

    try {
      let question = null;
      if (questionOverride !== null && questionOverride !== undefined) {
        question = String(questionOverride).trim();
      }

      if (!question) {
        const conceptName = conceptInfo?.name || concept.replace(/_/g, " ").replace(/-/g, " ");
        question = `Explain ${conceptName}`;
      }

      const response = await getExplanation(subject, concept, question);
      const rawExplanation = response.explanation || response.text || "";
      setExplanation(cleanMarkdown(rawExplanation));

      const refData = await getReflection();
      setReflection(refData);
    } catch (err) {
      console.error(err);
      setError("Failed to load explanation. Please check if the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  function handleAskQuestion(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const question = customQuestion.trim();
    if (!question) {
      alert("Please enter a question first!");
      return;
    }

    setLoading(true);
    setError("");

    chatWithTeacher(subject, concept, question)
      .then(response => {
        if (response.error) {
          setError(response.response || "Could not get response from teacher");
        } else {
          setChatHistory([
            ...chatHistory,
            { type: "student", message: question },
            { type: "teacher", message: response.response }
          ]);
          setChatResponse(response.response);
        }
        setCustomQuestion("");
      })
      .catch(err => {
        console.error(err);
        setError("Failed to get response from teacher. Please try again.");
      })
      .finally(() => {
        setLoading(false);
      });
  }

  function handleTakeQuiz() {
    navigate(`/quiz/${subject}/${concept}`);
  }

  function handleExplainAgain() {
    startLearning(null, true);
  }

  async function handleDownloadPDF(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!explanation || !explanationRef.current) {
      alert("No explanation available to download.");
      return;
    }

    try {
      setDownloadingPDF(true);
      const title = `${conceptInfo?.name || "Explanation"} - ${subjectInfo?.name || ""}`;
      await downloadExplanationAsPDF(title, explanationRef.current);
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      alert("Failed to download PDF. Please try again.");
    } finally {
      setDownloadingPDF(false);
    }
  }

  const isAdapted = conceptStatus && conceptStatus.status !== "new";
  const statusLabel = conceptStatus?.status || "new";

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-8 animate-fade-in-down">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{conceptInfo?.name || "Learning"}</h1>
          <p className="text-gray-500 mb-6">{subjectInfo?.name}</p>

          <div className="flex flex-col items-center gap-4">
            {conceptStatus && (
              <div className="bg-white px-6 py-3 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center gap-2">
                <StatusBadge status={statusLabel} />
                {conceptStatus.confidence !== undefined && (
                  <div className="w-48">
                    <ConfidenceIndicator confidence={conceptStatus.confidence} showLabel={false} />
                    <p className="text-xs text-gray-400 text-center mt-1">{Math.round(conceptStatus.confidence * 100)}% confidence</p>
                  </div>
                )}
              </div>
            )}

            {isAdapted && (
              <div className="flex items-center gap-2 text-sm text-brand-600 bg-brand-50 px-4 py-2 rounded-lg border border-brand-100">
                <span>ℹ️</span>
                Adapted based on your learning progress
              </div>
            )}
          </div>

          {!explanation && !loading && (
            <button
              className="mt-8 px-8 py-3 bg-brand-600 text-white font-bold rounded-xl shadow-lg hover:bg-brand-700 hover:shadow-xl hover:-translate-y-0.5 transition-all"
              onClick={startLearning}
            >
              Start Learning
            </button>
          )}

          {loading && (
            <div className="mt-12 bg-white rounded-2xl p-8 shadow-sm">
              <LoadingSpinner message="Teacher is thinking..." />
            </div>
          )}

          {error && (
            <div className="mt-8 p-4 bg-red-50 text-red-600 rounded-xl border border-red-100">
              {error}
            </div>
          )}
        </div>

        {explanation && (
          <div className="space-y-8 animate-fade-in-up">
            {/* Content Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 md:p-12" ref={explanationRef}>
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                  components={{
                    h1: ({ node, ...props }) => <h1 className="text-3xl font-bold text-gray-900 mb-6 pb-2 border-b border-gray-100" {...props} />,
                    h2: ({ node, ...props }) => <h2 className="text-2xl font-bold text-gray-800 mt-8 mb-4" {...props} />,
                    h3: ({ node, ...props }) => <h3 className="text-xl font-bold text-gray-800 mt-6 mb-3" {...props} />,
                    p: ({ node, ...props }) => <p className="text-gray-700 leading-relaxed mb-4 text-base" {...props} />,
                    ul: ({ node, ...props }) => <ul className="list-disc pl-6 mb-4 space-y-2 text-gray-700" {...props} />,
                    ol: ({ node, ...props }) => <ol className="list-decimal pl-6 mb-4 space-y-2 text-gray-700" {...props} />,
                    li: ({ node, ...props }) => <li className="pl-1" {...props} />,
                    blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-brand-500 pl-4 italic bg-gray-50 py-3 pr-3 text-gray-600 rounded-r-lg my-6" {...props} />,
                    a: ({ node, ...props }) => <a className="text-brand-600 hover:text-brand-700 underline underline-offset-2" {...props} />,
                    code: ({ node, inline, className, children, ...props }) => {
                      const match = /language-(\w+)/.exec(className || '');
                      return !inline && match ? (
                        <div className="relative group">
                          <pre className="bg-gray-900 text-gray-100 p-4 rounded-xl overflow-x-auto mb-6 text-sm leading-relaxed border border-gray-700 shadow-inner" {...props}>
                            <code className={className}>{children}</code>
                          </pre>
                        </div>
                      ) : (
                        <code className="bg-gray-100 text-brand-700 px-1.5 py-0.5 rounded text-sm font-mono border border-gray-200" {...props}>
                          {children}
                        </code>
                      );
                    },
                    table: ({ node, ...props }) => <div className="overflow-x-auto mb-6"><table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg" {...props} /></div>,
                    thead: ({ node, ...props }) => <thead className="bg-gray-50" {...props} />,
                    th: ({ node, ...props }) => <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" {...props} />,
                    td: ({ node, ...props }) => <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 border-t border-gray-100" {...props} />,
                    img: ({ node, ...props }) => <img className="rounded-xl shadow-md max-w-full h-auto my-6" {...props} alt={props.alt || ''} />,
                  }}
                >
                  {explanation}
                </ReactMarkdown>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="sticky bottom-4 z-40 bg-white/90 backdrop-blur-md rounded-2xl shadow-lg border border-gray-200/50 p-4 flex flex-wrap justify-center gap-3">
              <button
                className="px-5 py-2.5 bg-brand-600 text-white font-medium rounded-xl hover:bg-brand-700 shadow-md hover:shadow-lg transition-all"
                onClick={handleTakeQuiz}
              >
                📝 Take Quiz
              </button>
              <button
                className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors flex items-center gap-2"
                onClick={handleDownloadPDF}
                disabled={downloadingPDF}
              >
                {downloadingPDF ? "⏳ Downloading..." : "📥 Save PDF"}
              </button>
              <button
                className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors"
                onClick={handleExplainAgain}
              >
                🔄 Explain Again
              </button>
              <button
                className={`px-5 py-2.5 font-medium rounded-xl transition-colors border ${showAskQuestion ? 'bg-brand-50 border-brand-200 text-brand-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                onClick={() => setShowAskQuestion(!showAskQuestion)}
              >
                🙋 Ask Question
              </button>
            </div>

            {/* Q&A Section */}
            {showAskQuestion && (
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 animate-fade-in-up">
                <h3 className="text-lg font-bold text-gray-900 mb-2">Ask Your Teacher</h3>
                <p className="text-sm text-gray-500 mb-6">
                  Have a question about this topic? Ask it here and the teacher will answer within the context of this chapter!
                </p>

                {/* Chat History */}
                {chatHistory.length > 0 && (
                  <div className="space-y-4 mb-6 max-h-96 overflow-y-auto p-4 bg-gray-50 rounded-xl">
                    {chatHistory.map((msg, idx) => (
                      <div key={idx} className={`flex flex-col ${msg.type === "student" ? "items-end" : "items-start"}`}>
                        <span className={`text-xs font-bold mb-1 ${msg.type === "student" ? "text-brand-600" : "text-green-600"}`}>
                          {msg.type === "student" ? "You" : "Teacher"}
                        </span>
                        <div className={`p-4 rounded-2xl max-w-[85%] text-sm leading-relaxed ${msg.type === "student"
                            ? "bg-brand-50 text-brand-900 rounded-tr-none"
                            : "bg-white text-gray-800 shadow-sm border border-gray-100 rounded-tl-none"
                          }`}>
                          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {msg.message}
                          </ReactMarkdown>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Input Area */}
                <div className="relative">
                  <textarea
                    className="w-full p-4 pr-32 rounded-xl border border-gray-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-shadow resize-none bg-white text-gray-900 min-h-[100px]"
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    placeholder="e.g., Can you explain this with an example?"
                    disabled={loading}
                  />
                  <div className="absolute bottom-4 right-4 flex gap-2">
                    <button
                      className="px-4 py-2 bg-gray-100 text-gray-600 font-medium rounded-lg hover:bg-gray-200 transition-colors text-sm"
                      onClick={() => {
                        setShowAskQuestion(false);
                        setCustomQuestion("");
                      }}
                      disabled={loading}
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 transition-all shadow-sm hover:shadow text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={handleAskQuestion}
                      disabled={loading || !customQuestion.trim()}
                    >
                      {loading ? "Thinking..." : "Send"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <button
              className="w-full py-4 text-center text-gray-500 hover:text-gray-700 font-medium transition-colors"
              onClick={() => navigate(`/subjects/${subject}`)}
            >
              ← Back to Chapters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
