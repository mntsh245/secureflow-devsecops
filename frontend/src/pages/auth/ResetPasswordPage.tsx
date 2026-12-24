import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Alert,
  Button,
  buttonClasses,
  FormField,
  Input,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../services/api";
import { authApi } from "../../services/auth";
import { AuthCardLayout } from "./AuthCardLayout";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const { setAuthenticatedUser } = useAuth();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!token) {
      setError("Reset token is missing from the link.");
      return;
    }
    if (password.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authApi.resetPassword({
        token,
        password,
        confirmPassword,
      });
      setAuthenticatedUser(null);
      setSuccess(result.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to reset password right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Choose a new password"
      description="Resetting your password revokes all existing active sessions."
      footer={
        <Link
          to="/login"
          className="font-medium text-sf-primary hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      {!token ? (
        <Alert variant="danger" title="Missing reset token">
          Open the password reset link from your email, or{" "}
          <Link to="/forgot-password" className="underline">
            request a new one
          </Link>
          .
        </Alert>
      ) : success ? (
        <div className="space-y-4">
          <Alert variant="success" title="Password updated">
            {success}
          </Alert>
          <Link
            to="/login"
            className={buttonClasses({
              variant: "primary",
              className: "w-full",
            })}
          >
            Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          {error && <Alert variant="danger">{error}</Alert>}

          <FormField
            id="reset-password"
            label="New password"
            helperText="At least 10 characters with uppercase, lowercase, and a number."
          >
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>

          <FormField id="reset-confirm" label="Confirm new password">
            <Input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </FormField>

          <Button type="submit" isLoading={isSubmitting} className="w-full">
            Update Password
          </Button>
        </form>
      )}
    </AuthCardLayout>
  );
}
