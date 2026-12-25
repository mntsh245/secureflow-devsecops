import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { AuditLogsPage } from "../pages/audit-logs/AuditLogsPage";
import { AcceptInvitePage } from "../pages/auth/AcceptInvitePage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { ResetPasswordPage } from "../pages/auth/ResetPasswordPage";
import { SignupPage } from "../pages/auth/SignupPage";
import { VerifyEmailPage } from "../pages/auth/VerifyEmailPage";
import { DeploymentsPage } from "../pages/deployments/DeploymentsPage";
import { IntegrationsPage } from "../pages/integrations/IntegrationsPage";
import { OnboardingPage } from "../pages/onboarding/OnboardingPage";
import { OverviewPage } from "../pages/overview/OverviewPage";
import { PipelineDetailPage } from "../pages/pipelines/PipelineDetailPage";
import { PipelinesPage } from "../pages/pipelines/PipelinesPage";
import { ProfilePage } from "../pages/profile/ProfilePage";
import { ProjectDetailPage } from "../pages/projects/ProjectDetailPage";
import { ProjectsPage } from "../pages/projects/ProjectsPage";
import { HomePage } from "../pages/public/HomePage";
import { ReportsPage } from "../pages/reports/ReportsPage";
import { RepositoriesPage } from "../pages/repositories/RepositoriesPage";
import { ScansPage } from "../pages/scans/ScansPage";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { TeamPage } from "../pages/team/TeamPage";
import { FindingDetailPage } from "../pages/vulnerabilities/FindingDetailPage";
import { VulnerabilitiesPage } from "../pages/vulnerabilities/VulnerabilitiesPage";
import { ProtectedRoute } from "./ProtectedRoute";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public homepage */}
        <Route path="/" element={<HomePage />} />

        {/* Authentication pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/accept-invite" element={<AcceptInvitePage />} />

        {/* Guided onboarding wizard */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        {/* Protected authenticated application — all 13 routes live */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/overview" replace />} />
          <Route path="overview" element={<OverviewPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:id" element={<ProjectDetailPage />} />
          <Route path="repositories" element={<RepositoriesPage />} />
          <Route path="pipelines" element={<PipelinesPage />} />
          <Route path="pipelines/:id" element={<PipelineDetailPage />} />
          <Route path="vulnerabilities" element={<VulnerabilitiesPage />} />
          <Route path="vulnerabilities/:id" element={<FindingDetailPage />} />
          <Route path="scans" element={<ScansPage />} />
          <Route path="deployments" element={<DeploymentsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="team" element={<TeamPage />} />
          <Route path="integrations" element={<IntegrationsPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
