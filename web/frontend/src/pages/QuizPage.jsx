import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getQuiz, getChapters, getSubjects, getStudentContext } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";

export default function QuizPage() {
  const { subject, concept } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [selectedOption, setSelectedOption] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Quiz session state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [quizSessionComplete, setQuizSessionComplete] = useState(false);
  const [sessionScore, setSessionScore] = useState({ correct: 0, total: 0 });

  const [conceptInfo, setConceptInfo] = useState(null);
  const [subjectInfo, setSubjectInfo] = useState(null);

  useEffect(() => {
    loadConceptInfo();
  }, [subject, concept]);

  async function loadConceptInfo() {
    try {
      const context = getStudentContext();
      if (!context) {
        navigate("/setup");
        return;
      }

      const conceptId = concept;

      const chaptersData = await getChapters(context.class_number, subject);
      const foundConcept = chaptersData.chapters?.find(c => c.id === conceptId);
      setConceptInfo(foundConcept);

      const subjectsData = await getSubjects(context.class_number);
      const subj = subjectsData.subjects?.find(s => s.id === subject);
      setSubjectInfo(subj);
    } catch (err) {
      console.error("Failed to load concept info:", err);
    }
  }

  useEffect(() => {
    if (conceptInfo) {
      startQuizSession();
    }
  }, [subject, concept, conceptInfo]);

  async function startQuizSession() {
    setLoading(true);
    setError("");
    setQuestions([]);
    setAnswers([]);
    setCurrentQuestionIndex(0);
    setQuizSessionComplete(false);
    setSessionScore({ correct: 0, total: 0 });
    setQuiz(null);
    setResult(null);
    setSelectedOption("");

    try {
      // Load 3-5 questions for the quiz session
      const numQuestions = 5;
      const questionPromises = [];

      for (let i = 0; i < numQuestions; i++) {
        questionPromises.push(getQuiz(subject, concept));
      }

      const loadedQuestions = await Promise.all(questionPromises);
      setQuestions(loadedQuestions);

      if (loadedQuestions.length > 0) {
        setQuiz(loadedQuestions[0]);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load quiz. Let's try that again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!selectedOption) {
      alert("Please select an answer first!");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const currentQuiz = questions[currentQuestionIndex];
      if (!currentQuiz) {
        throw new Error("Current quiz question not found");
      }

      const evaluationData = await getQuiz(subject, concept, selectedOption);

      const answerData = {
        question: currentQuiz.question,
        options: currentQuiz.options,
        selected: selectedOption,
        correct: evaluationData.correct,
        correctOption: evaluationData.correct_option || currentQuiz.correct_option
      };

      setAnswers([...answers, answerData]);

      const resultData = {
        question: currentQuiz.question,
        options: currentQuiz.options,
        correct: evaluationData.correct,
        correct_option: evaluationData.correct_option || currentQuiz.correct_option
      };

      setResult(resultData);

      if (evaluationData.correct) {
        setSessionScore(prev => ({ ...prev, correct: prev.correct + 1 }));
      }
      setSessionScore(prev => ({ ...prev, total: prev.total + 1 }));

      setSubmitting(false);
    } catch (err) {
      console.error(err);
      setError("Failed to submit answer. Let's try that again.");
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (currentQuestionIndex < questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      setQuiz(questions[nextIndex]);
      setResult(null);
      setSelectedOption("");
    } else {
      setQuizSessionComplete(true);
    }
  }

  function handleFinishQuiz() {
    navigate(`/learn/${subject}/${concept}`);
  }

  function handleRetryQuiz() {
    startQuizSession();
  }

  if (loading) {
    return (
      <div className="min-h-screen pt-20 flex justify-center bg-gray-50">
        <LoadingSpinner message="Generating your quiz..." />
      </div>
    );
  }

  if (error && !quiz && !loading) {
    return (
      <div className="min-h-screen pt-20 px-4 flex flex-col items-center bg-gray-50">
        <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 mb-6 max-w-md w-full text-center shadow-sm">
          {error}
        </div>
        <div className="flex gap-4">
          <button className="px-6 py-2.5 bg-brand-600 text-white font-medium rounded-xl hover:bg-brand-700 shadow-sm" onClick={startQuizSession}>
            Try Again
          </button>
          <button
            className="px-6 py-2.5 bg-white border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50"
            onClick={() => navigate(`/learn/${subject}/${concept}`)}
          >
            Back to Learning
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Quick Quiz</h1>
          <p className="text-gray-500 mt-2">{conceptInfo?.name} - {subjectInfo?.name}</p>
        </div>

        {questions.length > 0 && !quizSessionComplete && (
          <div className="mb-8">
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-brand-600 transition-all duration-500 ease-out rounded-full"
                style={{ width: `${((currentQuestionIndex + (result ? 1 : 0)) / questions.length) * 100}%` }}
              />
            </div>
            <p className="text-xs font-semibold text-gray-400 text-right uppercase tracking-wider">
              Question {currentQuestionIndex + 1} of {questions.length}
            </p>
          </div>
        )}

        {quizSessionComplete ? (
          <div className="bg-white rounded-3xl p-10 text-center shadow-lg border border-gray-100 animate-fade-in-up">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Quiz Complete! 🎉</h2>
            <div className="relative inline-flex items-center justify-center mb-8">
              <svg className="w-40 h-40 text-brand-100" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="currentColor" />
                <path d="M50 50 L50 20 A30 30 0 0 1 80 50 Z" fill="currentColor" className="text-brand-200" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold text-brand-600">{sessionScore.correct}</span>
                <span className="text-sm font-medium text-gray-400">of {sessionScore.total}</span>
              </div>
            </div>
            <p className="text-lg font-medium text-gray-600 mb-8">
              You scored <span className="font-bold text-gray-900">{Math.round((sessionScore.correct / sessionScore.total) * 100)}%</span> correctly
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <button
                className="px-6 py-3 bg-brand-600 text-white font-bold rounded-xl shadow-lg hover:bg-brand-700 hover:shadow-xl hover:-translate-y-0.5 transition-all"
                onClick={handleFinishQuiz}
              >
                Continue Learning
              </button>
              <button
                className="px-6 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                onClick={handleRetryQuiz}
              >
                Try Again
              </button>
              <button
                className="px-6 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                onClick={() => navigate(`/learn/${subject}/${concept}`)}
              >
                Review Explanation
              </button>
            </div>
          </div>
        ) : (
          quiz && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden animate-fade-in">
              <div className="p-8 bg-gradient-to-br from-gray-50 to-white border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-900 leading-relaxed">{quiz.question}</h2>
              </div>

              <div className="p-8 space-y-4">
                {Object.entries(quiz.options || {}).map(([key, value]) => (
                  <label
                    key={key}
                    className={`flex items-start p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 group ${selectedOption === key
                        ? "border-brand-500 bg-brand-50"
                        : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                      } ${result ? "cursor-default pointer-events-none opacity-80" : ""}`}
                  >
                    <input
                      type="radio"
                      name="quiz-answer"
                      value={key}
                      checked={selectedOption === key}
                      onChange={(e) => setSelectedOption(e.target.value)}
                      className="mt-1 w-4 h-4 text-brand-600 border-gray-300 focus:ring-brand-500"
                      disabled={!!result}
                    />
                    <div className="ml-4 flex-1">
                      <span className={`inline-block w-6 font-bold ${selectedOption === key ? "text-brand-700" : "text-gray-400"}`}>{key}.</span>
                      <span className={`font-medium ${selectedOption === key ? "text-gray-900" : "text-gray-600"}`}>{value}</span>
                    </div>
                  </label>
                ))}
              </div>

              {result ? (
                <div className={`p-8 border-t ${result.correct ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100"}`}>
                  <div className="flex items-start gap-4 mb-6">
                    <span className="text-3xl">{result.correct ? "🎉" : "❌"}</span>
                    <div>
                      <h3 className={`text-lg font-bold mb-1 ${result.correct ? "text-green-800" : "text-red-800"}`}>
                        {result.correct ? "Correct!" : "Incorrect"}
                      </h3>
                      <p className={`text-sm ${result.correct ? "text-green-700" : "text-red-700"}`}>
                        {result.correct
                          ? "Great job! You got it right. Keep up the good work!"
                          : <span>The correct answer was <strong>{result.correct_option}</strong>. Don't worry, keep practicing!</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      className="px-6 py-2.5 bg-white border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors"
                      onClick={() => navigate(`/learn/${subject}/${concept}`)}
                    >
                      Exit Quiz
                    </button>
                    <button
                      className="px-6 py-2.5 bg-brand-600 text-white font-bold rounded-xl shadow-md hover:bg-brand-700 hover:shadow-lg transition-all"
                      onClick={handleNext}
                    >
                      {currentQuestionIndex < questions.length - 1 ? "Next Question →" : "Finish Quiz"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 border-t border-gray-50 flex justify-end">
                  <button
                    className="px-8 py-3 bg-brand-600 text-white font-bold rounded-xl shadow-lg hover:bg-brand-700 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                    onClick={handleSubmit}
                    disabled={!selectedOption || submitting}
                  >
                    {submitting ? "Checking..." : "Submit Answer"}
                  </button>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
