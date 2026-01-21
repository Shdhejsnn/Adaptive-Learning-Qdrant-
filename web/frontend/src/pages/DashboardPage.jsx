import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getOrchestration, getReflection, getChapters, getStudentContext } from "../services/api";
import GamificationWidget from "../components/GamificationWidget";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [orchestration, setOrchestration] = useState(null);
  const [reflection, setReflection] = useState(null);
  const [conceptMap, setConceptMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      const context = getStudentContext();

      if (!context || !context.setup_complete) {
        navigate("/setup");
        return;
      }

      // Load concept map
      const subjects = ["science", "mathematics"];
      const concepts = {};

      for (const subject of subjects) {
        try {
          const chapters = await getChapters(context.class_number, subject);
          chapters.chapters?.forEach(ch => {
            concepts[ch.id] = { name: ch.name, subject };
          });
        } catch (e) {
          console.error(`Failed to load chapters for ${subject}:`, e);
        }
      }

      setConceptMap(concepts);

      const [orchData, refData] = await Promise.all([
        getOrchestration(),
        getReflection()
      ]);

      setOrchestration(orchData);
      setReflection(refData);
    } catch (err) {
      console.error(err);
      setError("Failed to load dashboard. Let's try that again.");
    } finally {
      setLoading(false);
    }
  }

  function getConceptInfo(conceptId) {
    return conceptMap[conceptId] || { name: conceptId.replace(/_/g, " ").replace(/-/g, " "), subject: "science" };
  }

  function getRecommendationIcon(type) {
    switch (type) {
      case "practice": return "🎯";
      case "revision": return "🔄";
      case "learn": return "📚";
      default: return "✨";
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-gray-50 flex items-center justify-center">
        <LoadingSpinner message="Loading your dashboard..." />
      </div>
    );
  }

  const summary = orchestration?.summary || {};
  const totalConcepts = (summary.weak_count || 0) + (summary.learning_count || 0) + (summary.stable_count || 0);
  const context = getStudentContext();

  const StatCard = ({ number, label, colorClass, icon }) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className={`p-3 rounded-xl w-12 h-12 flex items-center justify-center mb-4 ${colorClass} bg-opacity-10 text-xl`}>
        {icon}
      </div>
      <div className="text-3xl font-bold text-gray-900 mb-1">{number}</div>
      <div className="text-sm font-medium text-gray-500">{label}</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-12 animate-fade-in">

        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Your Dashboard</h1>
          <p className="mt-2 text-lg text-gray-500">Welcome back! Here's what you should focus on today.</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">
            {error}
          </div>
        )}

        {/* Two Column Layout: Main Content + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatCard
                number={summary.weak_count || 0}
                label="Need Practice"
                colorClass="text-red-600 bg-red-600"
                icon="🎯"
              />
              <StatCard
                number={summary.learning_count || 0}
                label="Learning"
                colorClass="text-amber-600 bg-amber-600"
                icon="⚡"
              />
              <StatCard
                number={summary.stable_count || 0}
                label="Well Known"
                colorClass="text-green-600 bg-green-600"
                icon="✅"
              />
              <StatCard
                number={totalConcepts}
                label="Total Concepts"
                colorClass="text-blue-600 bg-blue-600"
                icon="📊"
              />
            </div>

            {/* Recommendations Section */}
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <span>🌟</span> Recommended Actions
              </h2>

              {orchestration?.recommendations && orchestration.recommendations.length > 0 ? (
                <div className="grid gap-6">
                  {orchestration.recommendations.map((rec, index) => (
                    <div key={index} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:border-brand-100 hover:shadow-md transition-all">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start gap-4">
                          <span className="text-3xl bg-blue-50 p-3 rounded-xl">{getRecommendationIcon(rec.type)}</span>
                          <div>
                            <h3 className="text-lg font-bold text-gray-900">
                              {rec.type === "practice" && "Practice These Concepts"}
                              {rec.type === "revision" && "Time for Revision"}
                              {rec.type === "learn" && "Continue Learning"}
                            </h3>
                            <p className="text-gray-600 mt-1">{rec.message}</p>
                          </div>
                        </div>
                        <StatusBadge
                          status={rec.priority === "high" ? "weak" : rec.priority === "medium" ? "learning" : "stable"}
                        />
                      </div>

                      {rec.concepts && rec.concepts.length > 0 && (
                        <div className="flex flex-wrap gap-2 pl-[4.5rem]">
                          {rec.concepts.map((c, idx) => {
                            const info = getConceptInfo(c.concept_id);
                            return (
                              <button
                                key={idx}
                                className="px-4 py-2 bg-gray-50 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-brand-50 hover:text-brand-700 hover:border-brand-200 transition-colors"
                                onClick={() => navigate(`/learn/${info.subject}/${c.concept_id}`)}
                              >
                                {info.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl p-12 text-center border-dashed border-2 border-gray-200">
                  <span className="text-4xl block mb-4">🚀</span>
                  <h3 className="text-lg font-bold text-gray-900">Start Your Learning Journey!</h3>
                  <p className="text-gray-500 mt-2">Choose a subject to begin learning and building your knowledge.</p>
                </div>
              )}
            </div>

            {/* Recent Activity / Overview */}
            {reflection && (reflection.weak_concepts?.length > 0 || reflection.learning_concepts?.length > 0) && (
              <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
                <h2 className="text-xl font-bold text-gray-900 mb-6">Quick Overview</h2>
                <div className="grid sm:grid-cols-2 gap-8">
                  {reflection.weak_concepts && reflection.weak_concepts.length > 0 && (
                    <div className="p-4 bg-red-50 rounded-xl border border-red-100">
                      <h4 className="font-bold text-red-800 mb-2">Need Practice ({reflection.weak_concepts.length})</h4>
                      <p className="text-sm text-red-600">Focus on these to strengthen your understanding</p>
                    </div>
                  )}
                  {reflection.learning_concepts && reflection.learning_concepts.length > 0 && (
                    <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
                      <h4 className="font-bold text-amber-800 mb-2">Currently Learning ({reflection.learning_concepts.length})</h4>
                      <p className="text-sm text-amber-600">Keep practicing to master these concepts</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Gamification Widget */}
            {context?.student_id && (
              <GamificationWidget studentId={context.student_id} />
            )}

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">Quick Actions</h3>
              <button
                className="w-full flex items-center justify-between p-4 rounded-xl border border-brand-100 bg-brand-50 text-brand-700 font-medium hover:bg-brand-100 transition-colors"
                onClick={() => navigate("/subjects")}
              >
                <span>Browse Subjects</span>
                <span>→</span>
              </button>
              <button
                className="w-full flex items-center justify-between p-4 rounded-xl border border-gray-100 bg-gray-50 text-gray-600 font-medium hover:bg-gray-100 transition-colors"
                onClick={() => navigate("/progress")}
              >
                <span>View Full Progress</span>
                <span>→</span>
              </button>
              <button
                className="w-full flex items-center justify-between p-4 rounded-xl border border-gray-100 bg-gray-50 text-gray-600 font-medium hover:bg-gray-100 transition-colors"
                onClick={() => navigate("/revision")}
              >
                <span>Revision Queue</span>
                <span>→</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
