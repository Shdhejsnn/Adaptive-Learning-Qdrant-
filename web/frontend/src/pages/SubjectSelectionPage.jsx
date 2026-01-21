import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSubjects, getStudentContext } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";

export default function SubjectSelectionPage() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadSubjects();
  }, []);

  async function loadSubjects() {
    try {
      setLoading(true);
      const context = getStudentContext();

      if (!context || !context.class_number) {
        navigate("/setup");
        return;
      }

      const data = await getSubjects(context.class_number);
      setSubjects(data.subjects || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load subjects. Please check if the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen pt-20 flex justify-center bg-gray-50">
        <LoadingSpinner message="Loading subjects..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen pt-20 px-4 flex flex-col items-center bg-gray-50">
        <div className="bg-red-50 text-red-600 p-4 rounded-lg shadow-sm border border-red-100 mb-6">
          {error}
        </div>
        <button
          className="px-6 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50"
          onClick={() => navigate("/setup")}
        >
          ← Back to Setup
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Choose a Subject</h1>
          <p className="text-gray-500">Select a subject to explore its concepts and start learning</p>
        </div>

        {subjects.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl shadow-sm border border-gray-100">
            <span className="text-4xl">📭</span>
            <p className="mt-4 text-gray-500">No subjects available for your class yet.</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {subjects.map((subject) => (
            <div
              key={subject.id}
              className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
              onClick={() => navigate(`/subjects/${subject.id}`)}
            >
              <div className="flex justify-between items-start mb-6">
                <div className="w-12 h-12 bg-brand-50 rounded-xl flex items-center justify-center text-2xl group-hover:bg-brand-600 group-hover:text-white transition-colors duration-300">
                  {subject.name.includes("Math") ? "📐" : "🔬"}
                </div>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </span>
              </div>

              <h2 className="text-2xl font-bold text-gray-900 mb-3">{subject.name}</h2>
              <p className="text-gray-500 line-clamp-2">{subject.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 flex justify-center gap-4">
          <button
            className="px-6 py-2.5 bg-white border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors"
            onClick={() => navigate("/progress")}
          >
            View Progress
          </button>
          <button
            className="px-6 py-2.5 bg-white border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors"
            onClick={() => navigate("/revision")}
          >
            Revision Queue
          </button>
        </div>
      </div>
    </div>
  );
}
