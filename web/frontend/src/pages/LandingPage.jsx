import { useNavigate } from "react-router-dom";
import { getStudentContext } from "../services/api";

export default function LandingPage() {
  const navigate = useNavigate();
  const context = getStudentContext();

  function handleStart() {
    if (context && context.setup_complete) {
      navigate("/dashboard");
    } else {
      navigate("/setup");
    }
  }

  const SecondaryButton = ({ onClick, children }) => (
    <button
      onClick={onClick}
      className="px-6 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white font-medium hover:bg-white/20 transition-all duration-200"
    >
      {children}
    </button>
  );

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-brand-600 via-indigo-600 to-purple-700">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -right-1/2 w-[200%] h-[200%] bg-[radial-gradient(circle,rgba(255,255,255,0.1)_0%,transparent_70%)] animate-float" />
      </div>

      <div className="relative z-10 max-w-4xl px-6 text-center text-white">
        <div className="mb-8 inline-block p-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 animate-fade-in-up">
          <span className="text-4xl">📚</span>
        </div>

        <h1 className="text-6xl md:text-7xl font-bold mb-6 tracking-tight drop-shadow-sm">
          Adaptive Learning
        </h1>

        <p className="text-xl md:text-2xl text-blue-100 mb-12 max-w-2xl mx-auto leading-relaxed font-light">
          Your personal teacher that remembers what you learn and adapts to help you improve.
          Start learning anytime, anywhere.
        </p>

        <div className="flex flex-col items-center gap-6">
          <button
            onClick={handleStart}
            className="px-10 py-4 bg-white text-brand-600 text-xl font-bold rounded-2xl shadow-xl hover:shadow-2xl hover:-translate-y-1 hover:scale-105 transition-all duration-300"
          >
            {context && context.setup_complete ? "Go to Dashboard" : "Start Learning"}
          </button>

          {context && context.setup_complete && (
            <div className="flex flex-wrap justify-center gap-4 mt-8 animate-fade-in">
              <SecondaryButton onClick={() => navigate("/subjects")}>
                Browse Subjects
              </SecondaryButton>
              <SecondaryButton onClick={() => navigate("/progress")}>
                View Progress
              </SecondaryButton>
              <SecondaryButton onClick={() => navigate("/revision")}>
                Revision Queue
              </SecondaryButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
