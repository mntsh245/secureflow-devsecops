import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, buttonClasses } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import { workspaceApi } from "../../services/workspace";
import { AuthCardLayout } from "./AuthCardLayout";

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") ?? "";
  const { isAuthenticated, user } = useAuth();
  const { setActiveWorkspaceId, refreshWorkspaces } = useWorkspace();
  const { showToast } = useToast();

  const [error, setError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);

  const handleAccept = async () => {
    setError(null);
    setIsAccepting(true);
    try {
      const result = await workspaceApi.acceptInvitation(token);
      setActiveWorkspaceId(result.workspace.id);
      await refreshWorkspaces();
      showToast({
        variant: "success",
        title: `Joined ${result.workspace.name}`,
        description: `Assigned role: ${result.role}`,
      });
      navigate("/app/overview", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to accept this invitation.",
      );
    } finally {
      setIsAccepting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Workspace Invitation"
      description="Accept your invitation to collaborate in SecureFlow."
      footer={
        <Link to="/" className="font-medium text-sf-primary hover:underline">
          Back to homepage
        </Link>
      }
    >
      {!token ? (
        <Alert variant="danger" title="Missing invitation token">
          Open the complete invitation link sent to your email.
        </Alert>
      ) : !isAuthenticated ? (
        <div className="space-y-4">
          <Alert variant="info" title="Sign in required">
            Sign in or create an account with the invited email address to
            accept this workspace invitation.
          </Alert>
          <div className="flex gap-2">
            <Link
              to="/login"
              state={{ from: `/accept-invite?token=${encodeURIComponent(token)}` }}
              className={buttonClasses({
                variant: "primary",
                className: "flex-1",
              })}
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className={buttonClasses({
                variant: "outline",
                className: "flex-1",
              })}
            >
              Sign Up
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <p className="text-sm text-sf-text-secondary">
            Signed in as <strong>{user?.email}</strong>. Click below to join the
            workspace.
          </p>
          <Button
            onClick={() => void handleAccept()}
            isLoading={isAccepting}
            className="w-full"
          >
            Accept Invitation
          </Button>
        </div>
      )}
    </AuthCardLayout>
  );
}
