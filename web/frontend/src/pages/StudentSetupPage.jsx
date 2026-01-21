import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getClasses, saveStudentContext } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";

export default function StudentSetupPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [studentId, setStudentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadClasses();
    const existing = localStorage.getItem("studentContext");
    if (existing) {
      try {
        const context = JSON.parse(existing);
        if (context.class_number && context.student_id) {
          navigate("/subjects");
          return;
        }
      } catch (e) {
        // Invalid context, continue with setup
      }
    }
  }, []);

  async function loadClasses() {
    try {
      setLoading(true);
      const data = await getClasses();
      setClasses(data.classes || []);

      const existing = localStorage.getItem("studentContext");
      if (existing) {
        try {
          const context = JSON.parse(existing);
          setStudentId(context.student_id || generateStudentId());
        } catch (e) {
          setStudentId(generateStudentId());
        }
      } else {
        setStudentId(generateStudentId());
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load classes. Please check if the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  function generateStudentId() {
    return `S${Date.now().toString().slice(-6)}`;
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!selectedClass) {
      alert("Please select a class");
      return;
    }

    const context = {
      student_id: studentId,
      class_number: parseInt(selectedClass),
      setup_complete: true
    };

    saveStudentContext(context);
    navigate("/subjects");
  }

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <LoadingSpinner message="Loading available classes..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 border border-gray-100 animate-fade-in-up">
        <div className="text-center mb-8">
          <span className="text-4xl mb-4 block">👋</span>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome to Adaptive Learning</h1>
          <p className="text-gray-500">
            Let's set up your learning profile to get started
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="class-select" className="block text-sm font-medium text-gray-700">
              Select Your Class
            </label>
            <div className="relative">
              <select
                id="class-select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="block w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-colors"
                required
              >
                <option value="">Choose your class...</option>
                {classes.map((classNum) => (
                  <option key={classNum} value={classNum}>
                    Class {classNum}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="student-id" className="block text-sm font-medium text-gray-700">
              Student ID
            </label>
            <input
              id="student-id"
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="block w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 text-gray-900 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-colors"
              placeholder="Auto-generated"
              readOnly
            />
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <span className="text-blue-500">ℹ️</span> This ID helps us remember your progress
            </p>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-6 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
          >
            Start Learning
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-gray-400">
          Your progress will be saved automatically as you learn
        </p>
      </div>
    </div>
  );
}
