import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Alert, Button, FormField, Input } from "../../components/ui";
import { ApiError } from "../../services/api";
import { authApi } from "../../services/auth";
import { AuthCardLayout } from "./AuthCardLayout";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim().includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authApi.forgotPassword(email.trim());
      setSubmittedMessage(result.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to process your request right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Reset your password"
      description="Enter your email address to receive a time-limited reset link."
      footer={
        <Link
          to="/login"
          className="font-medium text-sf-primary hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      {submittedMessage ? (
        <div className="space-y-4">
          <Alert variant="success" title="Check your email">
            {submittedMessage}
          </Alert>
          <p className="text-xs text-sf-text-muted">
            In local development without SMTP configured, the reset link is
            printed in the backend server terminal.
          </p>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          {error && <Alert variant="danger">{error}</Alert>}

          <FormField id="forgot-email" label="Email address">
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <Button type="submit" isLoading={isSubmitting} className="w-full">
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthCardLayout>
  );
}
