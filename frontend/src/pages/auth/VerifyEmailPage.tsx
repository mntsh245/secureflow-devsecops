import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Alert,
  Button,
  buttonClasses,
  LoadingState,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { ApiError } from "../../services/api";
import { authApi } from "../../services/auth";
import { AuthCardLayout } from "./AuthCardLayout";

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { user, isAuthenticated, setAuthenticatedUser } = useAuth();
  const { showToast } = useToast();

  const [status, setStatus] = useState<
    "idle" | "verifying" | "verified" | "error"
  >(token ? "verifying" : user?.emailVerifiedAt ? "verified" : "idle");
  const [message, setMessage] = useState<string>("");
  const [isResending, setIsResending] = useState(false);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!token || attemptedRef.current) return;
    attemptedRef.current = true;

    const verify = async () => {
      setStatus("verifying");
      try {
        const result = await authApi.verifyEmail(token);
        if (isAuthenticated && user?.id === result.user.id) {
          setAuthenticatedUser(result.user);
        }
        setStatus("verified");
        setMessage(result.message);
      } catch (err) {
        setStatus("error");
        setMessage(
          err instanceof ApiError
            ? err.message
            : "Unable to verify email address.",
        );
      }
    };

    void verify();
  }, [token, isAuthenticated, user?.id, setAuthenticatedUser]);

  const handleResend = async () => {
    setIsResending(true);
    try {
      const result = await authApi.resendVerification();
      showToast({
        variant: "success",
        title: "Verification email requested",
        description: result.message,
      });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Failed to resend email",
        description: err instanceof ApiError ? err.message : "Please try again.",
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthCardLayout
      title="Verify your email"
      description="Confirm ownership of your email address to unlock full platform access."
      footer={
        <Link to="/" className="font-medium text-sf-primary hover:underline">
          Return to homepage
        </Link>
      }
    >
      {status === "verifying" && (
        <LoadingState label="Validating verification link..." />
      )}

      {status === "verified" && (
        <div className="space-y-4">
          <Alert variant="success" title="Email verified">
            {message || "Your email address has been verified."}
          </Alert>
          <Link
            to={isAuthenticated ? "/app/overview" : "/login"}
            className={buttonClasses({
              variant: "primary",
              className: "w-full",
            })}
          >
            {isAuthenticated ? "Go to Workspace" : "Sign In"}
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-4">
          <Alert variant="danger" title="Verification failed">
            {message}
          </Alert>
          {isAuthenticated && !user?.emailVerifiedAt ? (
            <Button
              onClick={() => void handleResend()}
              isLoading={isResending}
              className="w-full"
            >
              Resend Verification Email
            </Button>
          ) : (
            <Link
              to="/login"
              className={buttonClasses({
                variant: "outline",
                className: "w-full",
              })}
            >
              Back to Sign In
            </Link>
          )}
        </div>
      )}

      {status === "idle" && (
        <div className="space-y-4">
          <Alert variant="info" title="Check your inbox">
            We sent a verification link to{" "}
            <strong>{user?.email ?? "your email address"}</strong>. In local
            development without SMTP configured, check the backend server
            terminal for the link.
          </Alert>
          <div className="flex flex-col gap-2">
            {isAuthenticated && !user?.emailVerifiedAt && (
              <Button
                variant="outline"
                isLoading={isResending}
                onClick={() => void handleResend()}
                className="w-full"
              >
                Resend Verification Link
              </Button>
            )}
            <Link
              to="/app/overview"
              className={buttonClasses({
                variant: "primary",
                className: "w-full",
              })}
            >
              Continue to Application
            </Link>
          </div>
        </div>
      )}
    </AuthCardLayout>
  );
}
