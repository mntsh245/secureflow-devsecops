import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { ALL_NAV_ITEMS } from "../config/navigation";
import { AuditLogsPage } from "../pages/audit-logs/AuditLogsPage";
import { AcceptInvitePage } from "../pages/auth/AcceptInvitePage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { ResetPasswordPage } from "../pages/auth/ResetPasswordPage";
import { SignupPage } from "../pages/auth/SignupPage";
import { VerifyEmailPage } from "../pages/auth/VerifyEmailPage";
import { OnboardingPage } from "../pages/onboarding/OnboardingPage";
import { OverviewPage } from "../pages/overview/OverviewPage";
import { PlaceholderModulePage } from "../pages/PlaceholderModulePage";
import { ProfilePage } from "../pages/profile/ProfilePage";
import { ProjectDetailPage } from "../pages/projects/ProjectDetailPage";
import { ProjectsPage } from "../pages/projects/ProjectsPage";
import { HomePage } from "../pages/public/HomePage";
import { RepositoriesPage } from "../pages/repositories/RepositoriesPage";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { TeamPage } from "../pages/team/TeamPage";
import { ProtectedRoute } from "./ProtectedRoute";

const LIVE_PATHS = new Set([
  "/app/overview",
  "/app/projects",
  "/app/repositories",
  "/app/team",
  "/app/audit-logs",
  "/app/settings",
  "/app/profile",
]);

const moduleItems = ALL_NAV_ITEMS.filter((item) => !LIVE_PATHS.has(item.to));

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public homepage */}
        <Route path="/" element={<HomePage />} />

        {/* Phase 3 authentication pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/accept-invite" element={<AcceptInvitePage />} />

        {/* Phase 4 guided onboarding wizard */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        {/* Protected authenticated application */}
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
          <Route path="team" element={<TeamPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          {moduleItems.map((item) => (
            <Route
              key={item.to}
              path={item.to.replace(/^\/app\//, "")}
              element={<PlaceholderModulePage item={item} />}
            />
          ))}
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
