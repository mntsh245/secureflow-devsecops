import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Logo,
  ThemeToggle,
} from "../../components/ui";

interface AuthCardLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCardLayout({
  title,
  description,
  children,
  footer,
}: AuthCardLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-sf-bg text-sf-text">
      <header className="flex h-16 items-center justify-between border-b border-sf-border bg-sf-topbar px-4 sm:px-6">
        <Link to="/" aria-label="Back to SecureFlow homepage">
          <Logo size="sm" />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>{children}</CardContent>
          </Card>
          {footer && (
            <div className="text-center text-sm text-sf-text-muted">
              {footer}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
