import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { ALL_NAV_ITEMS } from "../config/navigation";
import { AuthShellPage } from "../pages/auth/AuthShellPage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { ResetPasswordPage } from "../pages/auth/ResetPasswordPage";
import { SignupPage } from "../pages/auth/SignupPage";
import { VerifyEmailPage } from "../pages/auth/VerifyEmailPage";
import { OverviewPage } from "../pages/overview/OverviewPage";
import { PlaceholderModulePage } from "../pages/PlaceholderModulePage";
import { ProfilePage } from "../pages/profile/ProfilePage";
import { HomePage } from "../pages/public/HomePage";
import { ProtectedRoute } from "./ProtectedRoute";

const moduleItems = ALL_NAV_ITEMS.filter(
  (item) => item.to !== "/app/overview" && item.to !== "/app/profile",
);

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

        {/* Phase 4 onboarding wizard shell */}
        <Route
          path="/onboarding"
          element={
            <AuthShellPage
              title="Workspace Onboarding"
              description="Guided four-step setup wizard after account verification."
              phase="Phase 4"
              plannedItems={[
                "Step 1: Create workspace",
                "Step 2: Connect GitHub App (optional)",
                "Step 3: Select authorized repositories",
                "Step 4: Complete setup",
              ]}
              secondaryLink={{ to: "/app/overview", label: "Go to Workspace" }}
            />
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
