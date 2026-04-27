import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import ResumeUploadPage from "./pages/ResumeUploadPage";
import SkillAnalysisPage from "./pages/SkillAnalysisPage";
import LearningRoadmapPage from "./pages/LearningRoadmapPage";
import AITutorPage from "./pages/AITutorPage";
import CodingPracticePage from "./pages/CodingPracticePage";
import EvaluationDashboardPage from "./pages/EvaluationDashboardPage";
import ProjectsPage from "./pages/ProjectsPage";
import MockInterviewPage from "./pages/MockInterviewPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="/resume-upload" element={<ResumeUploadPage />} />
        <Route path="/skill-analysis" element={<SkillAnalysisPage />} />
        <Route path="/learning-roadmap" element={<LearningRoadmapPage />} />
        <Route path="/ai-tutor" element={<AITutorPage />} />
        <Route path="/coding-practice" element={<CodingPracticePage />} />
        <Route path="/evaluation" element={<EvaluationDashboardPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/mock-interview" element={<MockInterviewPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
