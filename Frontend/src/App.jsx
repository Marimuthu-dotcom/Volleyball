import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';

import { LoginPage } from './pages/auth/LoginPage.jsx';
import { RegisterInvitePage } from './pages/auth/RegisterInvitePage.jsx';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage.jsx';
import { UnauthorizedPage } from './pages/auth/UnauthorizedPage.jsx';
import { NotFoundPage } from './pages/auth/NotFoundPage.jsx';

import { PlayerDashboardPage } from './pages/player/PlayerDashboardPage.jsx';
import { PlayerAttendancePage } from './pages/player/PlayerAttendancePage.jsx';
import { PlayerAnalyticsPage } from './pages/player/PlayerAnalyticsPage.jsx';
import { PlayerInsightsPage } from './pages/player/PlayerInsightsPage.jsx';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx';
import { PlayerManagementPage } from './pages/admin/PlayerManagementPage.jsx';
import { OverallAnalyticsPage } from './pages/admin/OverallAnalyticsPage.jsx';
import { IndividualPlayerAnalyticsPage } from './pages/admin/IndividualPlayerAnalyticsPage.jsx';
import { GroundSettingsPage } from './pages/admin/GroundSettingsPage.jsx';
import { SystemSettingsPage } from './pages/admin/SystemSettingsPage.jsx';
import { ReportsPage } from './pages/admin/ReportsPage.jsx';
import { AuditLogsPage } from './pages/admin/AuditLogsPage.jsx';

import { AttendanceHistoryPage } from './pages/shared/AttendanceHistoryPage.jsx';
import { NotificationsPage } from './pages/shared/NotificationsPage.jsx';
import { AnnouncementsPage } from './pages/shared/AnnouncementsPage.jsx';
import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage.jsx';

function RootRedirect() {
  const { isAuthenticated, user, activeView } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.is_admin && activeView === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <Navigate to="/player/dashboard" replace />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register-invite" element={<RegisterInvitePage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* Admin Protected Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin={true}>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="attendance" element={<AttendanceHistoryPage adminScope={true} />} />
                <Route path="players" element={<PlayerManagementPage />} />
                <Route path="analytics" element={<OverallAnalyticsPage />} />
                <Route path="player-analytics" element={<IndividualPlayerAnalyticsPage />} />
                <Route path="ground-settings" element={<GroundSettingsPage />} />
                <Route path="system-settings" element={<SystemSettingsPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="announcements" element={<AnnouncementsPage adminMode={true} />} />
                <Route path="audit-logs" element={<AuditLogsPage />} />
                <Route path="profile" element={<ProfileSettingsPage />} />
              </Route>

              {/* Player Protected Routes */}
              <Route
                path="/player"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/player/dashboard" replace />} />
                <Route path="dashboard" element={<PlayerDashboardPage />} />
                <Route path="attendance" element={<PlayerAttendancePage />} />
                <Route path="history" element={<AttendanceHistoryPage adminScope={false} />} />
                <Route path="analytics" element={<PlayerAnalyticsPage />} />
                <Route path="insights" element={<PlayerInsightsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="announcements" element={<AnnouncementsPage adminMode={false} />} />
                <Route path="profile" element={<ProfileSettingsPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
