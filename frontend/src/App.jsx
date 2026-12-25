import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import JobsPage from './pages/public/JobsPage';
import JobDetailPage from './pages/public/JobDetailPage';
import TrackApplicationPage from './pages/public/TrackApplicationPage';
import CandidateLoginPage from './pages/public/CandidateLoginPage';
import CandidateRegisterPage from './pages/public/CandidateRegisterPage';
import MyApplicationsPage from './pages/public/MyApplicationsPage';
import NotFoundPage from './pages/public/NotFoundPage';
import AdminLayout from './layouts/AdminLayout';
import LoginPage from './pages/admin/LoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminCandidatesPage from './pages/admin/AdminCandidatesPage';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<JobsPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/track" element={<TrackApplicationPage />} />
        <Route path="/login" element={<CandidateLoginPage />} />
        <Route path="/register" element={<CandidateRegisterPage />} />
        <Route path="/my-applications" element={<MyApplicationsPage />} />
      </Route>

      <Route path="/admin/login" element={<LoginPage />} />

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="jobs" element={<AdminJobsPage />} />
        <Route path="applications" element={<AdminApplicationsPage />} />
        <Route path="candidates" element={<AdminCandidatesPage />} />
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
