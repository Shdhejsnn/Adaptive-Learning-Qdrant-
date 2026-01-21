import { useNavigate, useLocation } from "react-router-dom";
import { getStudentContext, logoutStudent } from "../services/api";

export default function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const context = getStudentContext();

  const handleLogout = () => {
    logoutStudent();
    navigate("/setup");
  };

  // Don't show navigation on landing page or setup
  if (location.pathname === "/" || location.pathname === "/setup") {
    return null;
  }

  const isActive = (path) => {
    if (path === "/subjects" && location.pathname.startsWith("/subjects")) return true;
    return location.pathname === path;
  };

  const NavLink = ({ to, children, pathMatch }) => (
    <button
      onClick={() => navigate(to)}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${isActive(pathMatch || to)
          ? "bg-brand-50 text-brand-600 shadow-sm"
          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
        }`}
    >
      {children}
    </button>
  );

  return (
    <nav className="sticky top-0 z-50 w-full glass border-b border-white/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => navigate("/dashboard")}
          >
            <span className="text-2xl transition-transform group-hover:scale-110">📚</span>
            <span className="font-bold text-xl bg-gradient-to-r from-brand-600 to-indigo-600 bg-clip-text text-transparent">
              Adaptive Learning
            </span>
          </div>

          <div className="flex items-center gap-2">
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/subjects" pathMatch="/subjects">Subjects</NavLink>
            <NavLink to="/progress">Progress</NavLink>
            <NavLink to="/revision">Revision</NavLink>

            <div className="h-6 w-px bg-gray-200 mx-2" />

            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg text-sm font-medium text-red-600 bg-red-50 border border-red-100 hover:bg-red-100 transition-colors"
              title={`Logout (${context?.student_id || "S001"})`}
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
