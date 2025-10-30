import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { OfflineBanner } from './components/feedback/OfflineBanner';
import { ToastContainer } from './components/feedback/ToastContainer';
import { AccountUsagePage } from './pages/AccountUsagePage';
import { AgentsPage } from './pages/AgentsPage';
import { AuthPage } from './pages/AuthPage';
import { BootstrapPage } from './pages/BootstrapPage';
import { HomePage } from './pages/HomePage';
import { KnowledgeDetailPage } from './pages/KnowledgeDetailPage';
import { KnowledgeListPage } from './pages/KnowledgeListPage';
import { ProjectDashboardPage } from './pages/ProjectDashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { SettingsPage } from './pages/SettingsPage';
import { WorkspacePage } from './pages/WorkspacePage';

function App() {
  return (
    <BrowserRouter>
      {/* Global Offline Banner */}
      <OfflineBanner />

      {/* Main Routes */}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/project/:id" element={<ProjectDashboardPage />} />
        <Route path="/workspace/:id" element={<WorkspacePage />} />
        <Route path="/knowledge" element={<KnowledgeListPage />} />
        <Route path="/knowledge/file/:id" element={<KnowledgeDetailPage />} />
        <Route path="/agents" element={<AgentsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/account/usage" element={<AccountUsagePage />} />
        <Route path="/bootstrap/*" element={<BootstrapPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Global Toast Notifications */}
      <ToastContainer />
    </BrowserRouter>
  );
}

export default App;

