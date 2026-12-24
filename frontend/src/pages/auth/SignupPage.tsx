import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Button, FormField, Input } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { ApiError } from "../../services/api";
import { authApi } from "../../services/auth";
import { AuthCardLayout } from "./AuthCardLayout";

export function SignupPage() {
  const navigate = useNavigate();
  const { setAuthenticatedUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) {
      nextErrors.name = "Full name must be at least 2 characters.";
    }
    if (!email.trim().includes("@")) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (password.length < 10) {
      nextErrors.password = "Password must be at least 10 characters.";
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    if (!acceptTerms) {
      nextErrors.acceptTerms = "You must accept the terms to continue.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        acceptTerms: true,
      });
      setAuthenticatedUser(result.user);
      showToast({
        variant: "success",
        title: "Account created",
        description: result.message,
      });
      navigate("/verify-email", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details && err.details.length > 0) {
          const mapped: Record<string, string> = {};
          for (const detail of err.details) {
            mapped[detail.field] = detail.message;
          }
          setFieldErrors(mapped);
        }
        setFormError(err.message);
      } else {
        setFormError("Unable to reach the authentication server.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Create your account"
      description="Start managing projects and automated security workflows."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-sf-primary hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
        {formError && <Alert variant="danger">{formError}</Alert>}

        <FormField id="signup-name" label="Full name" error={fieldErrors.name}>
          <Input
            id="signup-name"
            type="text"
            autoComplete="name"
            required
            placeholder="Alex Rivera"
            hasError={Boolean(fieldErrors.name)}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>

        <FormField id="signup-email" label="Work email" error={fieldErrors.email}>
          <Input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.com"
            hasError={Boolean(fieldErrors.email)}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>

        <FormField
          id="signup-password"
          label="Password"
          helperText="At least 10 characters with uppercase, lowercase, and a number."
          error={fieldErrors.password}
        >
          <Input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Create a strong password"
            hasError={Boolean(fieldErrors.password)}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <FormField
          id="signup-confirm"
          label="Confirm password"
          error={fieldErrors.confirmPassword}
        >
          <Input
            id="signup-confirm"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Re-enter your password"
            hasError={Boolean(fieldErrors.confirmPassword)}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </FormField>

        <div className="space-y-1">
          <label className="inline-flex cursor-pointer items-start gap-2.5 text-sm text-sf-text-secondary">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-sf-border accent-sf-primary"
            />
            <span>I accept the SecureFlow terms of service and privacy policy.</span>
          </label>
          {fieldErrors.acceptTerms && (
            <p role="alert" className="text-xs text-sf-danger-text">
              {fieldErrors.acceptTerms}
            </p>
          )}
        </div>

        <Button type="submit" isLoading={isSubmitting} className="w-full">
          Create Account
        </Button>
      </form>
    </AuthCardLayout>
  );
}
