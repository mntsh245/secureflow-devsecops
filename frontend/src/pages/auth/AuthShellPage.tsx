import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  buttonClasses,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Logo,
  ThemeToggle,
} from "../../components/ui";

interface RouteShellProps {
  title: string;
  description: string;
  phase: string;
  plannedItems: string[];
  secondaryLink?: { to: string; label: string };
}

export function AuthShellPage({
  title,
  description,
  phase,
  plannedItems,
  secondaryLink,
}: RouteShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-sf-bg text-sf-text">
      <header className="flex h-16 items-center justify-between border-b border-sf-border bg-sf-topbar px-4 sm:px-6">
        <Link to="/" aria-label="Back to SecureFlow homepage">
          <Logo size="sm" />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-sf-accent-soft text-sf-accent-soft-text">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <Badge variant="primary">{phase}</Badge>
            </div>
            <CardTitle className="text-xl">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="info" title="UI route shell only">
              Interactive forms, Argon2id hashing, HttpOnly sessions, and CSRF
              protection are intentionally deferred to <strong>{phase}</strong>{" "}
              per <code>MASTER_PROJECT_SPEC.md</code>.
            </Alert>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wider text-sf-text-muted uppercase">
                Planned scope
              </p>
              <ul className="list-inside list-disc space-y-1 text-sm text-sf-text-secondary">
                {plannedItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Link
                to="/"
                className={buttonClasses({
                  variant: "outline",
                  size: "md",
                  className: "flex-1",
                })}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Homepage</span>
              </Link>
              {secondaryLink ? (
                <Link
                  to={secondaryLink.to}
                  className={buttonClasses({
                    variant: "primary",
                    size: "md",
                    className: "flex-1",
                  })}
                >
                  {secondaryLink.label}
                </Link>
              ) : (
                <Link
                  to="/app/overview"
                  className={buttonClasses({
                    variant: "primary",
                    size: "md",
                    className: "flex-1",
                  })}
                >
                  App Shell
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
