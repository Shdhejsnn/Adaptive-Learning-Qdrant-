import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRevisionQueue, getChapters, getStudentContext } from "../services/api";
import StatusBadge from "../components/StatusBadge";
import ConfidenceIndicator from "../components/ConfidenceIndicator";
import LoadingSpinner from "../components/LoadingSpinner";

export default function RevisionQueuePage() {
  const navigate = useNavigate();
  const [revisionQueue, setRevisionQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [conceptMap, setConceptMap] = useState({});

  useEffect(() => {
    loadRevisionQueue();
  }, []);

  async function loadRevisionQueue() {
    try {
      setLoading(true);
      const context = getStudentContext();
      if (!context) {
        navigate("/setup");
        return;
      }

      const data = await getRevisionQueue();
      setRevisionQueue(data.revision_queue || []);

      const concepts = {};
      const subjects = ["science", "mathematics"];

      for (const subject of subjects) {
        try {
          const chapters = await getChapters(context.class_number, subject);
          chapters.chapters?.forEach(ch => {
            concepts[ch.id] = ch.name;
          });
        } catch (e) {
          console.error(`Failed to load chapters for ${subject}:`, e);
        }
      }

      setConceptMap(concepts);
    } catch (err) {
      console.error(err);
      setError("Failed to load revision queue. Let's try that again.");
    } finally {
      setLoading(false);
    }
  }

  function getConceptName(conceptId) {
    return conceptMap[conceptId] || conceptId.replace(/_/g, " ").replace(/-/g, " ");
  }

  function handleRevise(conceptId) {
    const subjects = ["science", "mathematics"];
    // Simple heuristic for now, better would be to store subject in revision item
    navigate(`/subjects`);
  }

  if (loading) {
    return (
      <div className="min-h-screen pt-20 flex justify-center bg-gray-50">
        <LoadingSpinner message="Loading your revision queue..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">

        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Revision Queue</h1>
          <p className="mt-2 text-gray-500">Concepts that need your attention</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 text-center">
            {error}
          </div>
        )}

        {revisionQueue.length === 0 && !error && (
          <div className="text-center py-16 bg-white rounded-3xl shadow-sm border border-gray-100">
            <span className="text-5xl block mb-6">🎉</span>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Great job!</h2>
            <p className="text-gray-500 mb-8">You don't have any concepts in your revision queue right now.</p>
            <button
              className="px-8 py-3 bg-brand-600 text-white font-bold rounded-xl shadow-lg hover:bg-brand-700 hover:shadow-xl hover:-translate-y-0.5 transition-all"
              onClick={() => navigate("/subjects")}
            >
              Continue Learning
            </button>
          </div>
        )}

        {revisionQueue.length > 0 && (
          <>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-3">
              <span className="text-xl">ℹ️</span>
              <p className="text-blue-800 text-sm font-medium">
                You have <strong>{revisionQueue.length}</strong> concept{revisionQueue.length !== 1 ? "s" : ""} that need revision.
                Focus on these to strengthen your understanding.
              </p>
            </div>

            <div className="space-y-4">
              {revisionQueue.map((item, index) => (
                <div
                  key={item.concept_id}
                  className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:border-brand-200 transition-all cursor-pointer group flex items-start gap-4"
                  onClick={() => handleRevise(item.concept_id)}
                >
                  <div className="w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full font-bold text-gray-500 text-sm group-hover:bg-brand-100 group-hover:text-brand-600 transition-colors">
                    {index + 1}
                  </div>

                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-bold text-gray-900 group-hover:text-brand-600 transition-colors">
                        {getConceptName(item.concept_id)}
                      </h3>
                      <StatusBadge status={item.status === "decaying" ? "weak" : item.status} />
                    </div>

                    <p className="text-gray-600 mb-4 bg-gray-50 p-3 rounded-lg text-sm border border-gray-100">
                      Inside: {item.reason}
                    </p>

                    <div className="w-full max-w-xs">
                      <ConfidenceIndicator confidence={item.confidence} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
