import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navigation from "./components/Navigation";
import LandingPage from "./pages/LandingPage";
import StudentSetupPage from "./pages/StudentSetupPage";
import DashboardPage from "./pages/DashboardPage";
import SubjectSelectionPage from "./pages/SubjectSelectionPage";
import ConceptSelectionPage from "./pages/ConceptSelectionPage";
import LearningPage from "./pages/LearningPage";
import QuizPage from "./pages/QuizPage";
import ProgressPage from "./pages/ProgressPage";
import RevisionQueuePage from "./pages/RevisionQueuePage";

function App() {
  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/setup" element={<StudentSetupPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/subjects" element={<SubjectSelectionPage />} />
        <Route path="/subjects/:subject" element={<ConceptSelectionPage />} />
        <Route path="/learn/:subject/:concept" element={<LearningPage />} />
        <Route path="/quiz/:subject/:concept" element={<QuizPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/revision" element={<RevisionQueuePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
