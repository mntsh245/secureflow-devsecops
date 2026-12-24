import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { PUBLIC_NAV_LINKS } from "../../config/navigation";
import { buttonClasses, Logo, ThemeToggle } from "../ui";

export function PublicLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-sf-bg text-sf-text">
      <header className="sticky top-0 z-40 border-b border-sf-border bg-sf-topbar backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0" aria-label="SecureFlow home">
            <Logo />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {PUBLIC_NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-sf-text-secondary transition-colors hover:text-sf-text"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <ThemeToggle />
            <Link
              to="/login"
              className={buttonClasses({ variant: "ghost", size: "sm" })}
            >
              Login
            </Link>
            <Link
              to="/signup"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Sign Up
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-sf-border bg-sf-surface text-sf-text-secondary hover:bg-sf-surface-hover hover:text-sf-text"
            >
              {mobileOpen ? (
                <X className="h-4.5 w-4.5" />
              ) : (
                <Menu className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-sf-border bg-sf-surface px-4 py-4 md:hidden">
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col gap-1"
            >
              {PUBLIC_NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-sf-text-secondary hover:bg-sf-bg-subtle hover:text-sf-text"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 flex items-center gap-2 border-t border-sf-border pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({
                    variant: "outline",
                    size: "sm",
                    className: "flex-1",
                  })}
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({
                    variant: "primary",
                    size: "sm",
                    className: "flex-1",
                  })}
                >
                  Sign Up
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-sf-border bg-sf-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="space-y-3 md:col-span-2">
              <Logo />
              <p className="max-w-sm text-sm text-sf-text-muted">
                Enterprise-grade DevSecOps management platform integrating
                source scanning, dependency analysis, secret detection,
                container security, DAST, and gated AWS deployments.
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold tracking-wider text-sf-text-muted uppercase">
                Platform
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <a
                    href="/#features"
                    className="text-sf-text-secondary hover:text-sf-text"
                  >
                    Features
                  </a>
                </li>
                <li>
                  <a
                    href="/#how-it-works"
                    className="text-sf-text-secondary hover:text-sf-text"
                  >
                    DevSecOps Workflow
                  </a>
                </li>
                <li>
                  <Link
                    to="/app/overview"
                    className="text-sf-text-secondary hover:text-sf-text"
                  >
                    Application Shell
                  </Link>
                </li>
                <li>
                  <Link
                    to="/onboarding"
                    className="text-sf-text-secondary hover:text-sf-text"
                  >
                    Onboarding Preview
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold tracking-wider text-sf-text-muted uppercase">
                Account
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/login"
                    className="text-sf-text-secondary hover:text-sf-text"
                  >
                    Login
                  </Link>
                </li>
                <li>
                  <Link
                    to="/signup"
                    className="text-sf-text-secondary hover:text-sf-text"
                  >
                    Sign Up
                  </Link>
                </li>
                <li>
                  <Link
                    to="/forgot-password"
                    className="text-sf-text-secondary hover:text-sf-text"
                  >
                    Forgot Password
                  </Link>
                </li>
                <li>
                  <a
                    href="/#documentation"
                    className="text-sf-text-secondary hover:text-sf-text"
                  >
                    Documentation
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-sf-border pt-6 text-xs text-sf-text-muted sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} SecureFlow. Specification v1.0.</p>
            <p>Phase 2 · UI &amp; Design System</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
