import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getChapters, getReflection, getConceptStatus, getSubjects, getStudentContext } from "../services/api";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

export default function ConceptSelectionPage() {
  const { subject } = useParams();
  const navigate = useNavigate();
  const [reflection, setReflection] = useState(null);
  const [concepts, setConcepts] = useState([]);
  const [subjectInfo, setSubjectInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadData();
  }, [subject]);

  async function loadData() {
    try {
      setLoading(true);
      const context = getStudentContext();

      if (!context || !context.class_number) {
        navigate("/setup");
        return;
      }

      // Load chapters for this subject
      const chaptersData = await getChapters(context.class_number, subject);
      setConcepts(chaptersData.chapters || []);

      // Load subject info
      const subjectsData = await getSubjects(context.class_number);
      const subj = subjectsData.subjects?.find(s => s.id === subject);
      setSubjectInfo(subj);

      // Load reflection
      try {
        const refData = await getReflection();
        setReflection(refData);
      } catch (err) {
        console.error("Failed to load reflection:", err);
      }
    } catch (err) {
      setError("Failed to load chapters. Please check if the backend is running.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleConceptClick(conceptId) {
    navigate(`/learn/${subject}/${conceptId}`);
  }

  if (loading) {
    return (
      <div className="min-h-screen pt-20 flex justify-center bg-gray-50">
        <LoadingSpinner message="Loading your progress..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col items-center mb-12">
          <span className="text-4xl mb-4 p-4 bg-white rounded-full shadow-sm">
            {subject === "mathematics" ? "📐" : "🔬"}
          </span>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{subjectInfo?.name || "Chapters"}</h1>
          <p className="text-gray-500">Choose a chapter to start learning</p>
        </div>

        {error && (
          <div className="max-w-xl mx-auto mb-8 p-4 bg-red-50 text-red-600 rounded-lg border border-red-100 text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {concepts.map((concept) => {
            const status = getConceptStatus(reflection, concept.id);
            const isRecommended = reflection?.recommended_next?.some(
              c => c.concept_id === concept.id
            );

            return (
              <div
                key={concept.id}
                className={`relative bg-white rounded-2xl p-6 border shadow-sm transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-lg group ${isRecommended
                    ? "border-amber-200 shadow-amber-50 ring-1 ring-amber-100"
                    : "border-gray-100 hover:border-brand-200"
                  }`}
                onClick={() => handleConceptClick(concept.id)}
              >
                {isRecommended && (
                  <div className="absolute -top-3 left-6 px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold uppercase tracking-wide rounded-full border border-amber-200 shadow-sm">
                    Recommended
                  </div>
                )}

                <div className="flex justify-between items-start mb-4 mt-2">
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-brand-600 transition-colors">
                    {concept.name}
                  </h3>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                  {status && status.status !== "new" ? (
                    <>
                      <StatusBadge status={status.status} />
                      {status.confidence !== undefined && (
                        <span className="text-xs font-medium text-gray-500">
                          {Math.round(status.confidence * 100)}% confidence
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <StatusBadge status="new" />
                      <span className="text-xs text-gray-400">Not started</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex justify-center gap-4">
          <button
            className="px-6 py-2.5 bg-white border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors"
            onClick={() => navigate("/subjects")}
          >
            ← Back to Subjects
          </button>
          <button
            className="px-6 py-2.5 bg-white border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors"
            onClick={() => navigate("/progress")}
          >
            View My Progress →
          </button>
        </div>
      </div>
    </div>
  );
}
