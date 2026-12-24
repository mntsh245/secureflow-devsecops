import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Monitor, ShieldCheck, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  PageHeader,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { ApiError } from "../../services/api";
import { authApi } from "../../services/auth";

export function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, setAuthenticatedUser, logoutAll } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name ?? "");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [isResending, setIsResending] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const sessionsQuery = useQuery({
    queryKey: ["auth", "sessions"],
    queryFn: authApi.listSessions,
  });

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError(null);
    setIsSavingProfile(true);
    try {
      const result = await authApi.updateProfile(name.trim());
      setAuthenticatedUser(result.user);
      showToast({
        variant: "success",
        title: "Profile updated",
        description: result.message,
      });
    } catch (err) {
      setProfileError(
        err instanceof ApiError ? err.message : "Failed to update profile.",
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setIsChangingPassword(true);
    try {
      const result = await authApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      void queryClient.invalidateQueries({ queryKey: ["auth", "sessions"] });
      showToast({
        variant: "success",
        title: "Password updated",
        description:
          result.revokedOtherSessions > 0
            ? `Revoked ${result.revokedOtherSessions} other active session(s).`
            : "Your password has been updated.",
      });
    } catch (err) {
      setPasswordError(
        err instanceof ApiError ? err.message : "Failed to change password.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      const result = await authApi.revokeSession(sessionId);
      if (result.loggedOutCurrent) {
        setAuthenticatedUser(null);
        navigate("/login", { replace: true });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["auth", "sessions"] });
      showToast({
        variant: "success",
        title: "Session revoked",
      });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Failed to revoke session",
        description: err instanceof ApiError ? err.message : "Please try again.",
      });
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    try {
      await logoutAll();
      showToast({
        variant: "info",
        title: "Signed out of all sessions",
      });
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  const handleResendVerification = async () => {
    setIsResending(true);
    try {
      const result = await authApi.resendVerification();
      showToast({
        variant: "success",
        title: "Verification link sent",
        description: result.message,
      });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Could not resend link",
        description: err instanceof ApiError ? err.message : "Please try again.",
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Manage your account details, password, and active server-side sessions."
        badge={user?.emailVerifiedAt ? "Verified" : "Unverified"}
      />

      {!user?.emailVerifiedAt && (
        <Alert variant="warning" title="Email verification pending">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <span>
              Verify <strong>{user?.email}</strong> to unlock full platform
              access.
            </span>
            <Button
              size="sm"
              variant="outline"
              isLoading={isResending}
              onClick={() => void handleResendVerification()}
            >
              Resend Verification
            </Button>
          </div>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account Details */}
        <Card>
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
            <CardDescription>
              Your name and verified email address.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
              {profileError && <Alert variant="danger">{profileError}</Alert>}
              <FormField id="profile-name" label="Full name">
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </FormField>
              <FormField id="profile-email" label="Email address">
                <Input id="profile-email" value={user?.email ?? ""} disabled />
              </FormField>
              <div className="flex items-center justify-between pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-sf-text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-sf-success" />
                  {user?.emailVerifiedAt ? "Email verified" : "Pending verification"}
                </span>
                <Button type="submit" size="sm" isLoading={isSavingProfile}>
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>
              Updating your password revokes all other active sessions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => void handleChangePassword(e)}
              className="space-y-4"
            >
              {passwordError && <Alert variant="danger">{passwordError}</Alert>}
              <FormField id="current-password" label="Current password">
                <Input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </FormField>
              <FormField
                id="new-password"
                label="New password"
                helperText="At least 10 characters with uppercase, lowercase, and a number."
              >
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </FormField>
              <FormField id="confirm-new-password" label="Confirm new password">
                <Input
                  id="confirm-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </FormField>
              <div className="flex justify-end pt-1">
                <Button type="submit" size="sm" isLoading={isChangingPassword}>
                  Update Password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Active Sessions */}
      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Active Sessions</CardTitle>
            <CardDescription>
              Server-side sessions stored securely in PostgreSQL.
            </CardDescription>
          </div>
          <Button
            variant="danger"
            size="sm"
            isLoading={isLoggingOutAll}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
            onClick={() => void handleLogoutAll()}
          >
            Logout All Sessions
          </Button>
        </CardHeader>
        <CardContent>
          {sessionsQuery.isLoading ? (
            <LoadingState label="Loading active sessions..." />
          ) : sessionsQuery.isError ? (
            <ErrorState
              title="Unable to load sessions"
              onRetry={() => void sessionsQuery.refetch()}
            />
          ) : (
            <ul className="divide-y divide-sf-border">
              {(sessionsQuery.data?.sessions ?? []).map((session) => (
                <li
                  key={session.id}
                  className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sf-bg-subtle text-sf-text-secondary">
                      <Monitor className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-sf-text">
                          {session.userAgent ?? "Unknown device"}
                        </p>
                        {session.isCurrent && (
                          <Badge variant="success">Current</Badge>
                        )}
                        {session.rememberMe && (
                          <Badge variant="muted">Extended</Badge>
                        )}
                      </div>
                      <p className="text-xs text-sf-text-muted">
                        IP: {session.ipAddress ?? "unknown"} · Last active:{" "}
                        {new Date(session.lastActiveAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={revokingId === session.id}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => void handleRevokeSession(session.id)}
                  >
                    Revoke
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
