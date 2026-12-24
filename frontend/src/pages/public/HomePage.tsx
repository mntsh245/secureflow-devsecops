import {
  Activity,
  ArrowRight,
  Blocks,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Container,
  FileSearch,
  GitBranch,
  KeyRound,
  Lock,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { Badge, buttonClasses, Card, CardContent, cn } from "../../components/ui";

const SECURITY_CHALLENGES = [
  {
    icon: ShieldAlert,
    title: "Fragmented security tooling",
    description:
      "SAST, dependency checks, secret scanning, and container audits often live in disconnected silos with inconsistent triage workflows.",
  },
  {
    icon: KeyRound,
    title: "Late vulnerability discovery",
    description:
      "Manual reviews catch exposed credentials and critical CVEs after merges, slowing releases and increasing remediation cost.",
  },
  {
    icon: Rocket,
    title: "Uncontrolled production promotion",
    description:
      "Without enforced security gates and immutable image digests, unverified artifacts can bypass staging checks and reach production.",
  },
];

const PLATFORM_FEATURES = [
  {
    icon: FileSearch,
    title: "Source Code Analysis (SAST)",
    description:
      "Automated Semgrep static analysis detects insecure patterns and coding vulnerabilities before code ships.",
  },
  {
    icon: Blocks,
    title: "Dependency & Container Scanning",
    description:
      "Trivy continuously audits package manifests, Docker images, and infrastructure definitions for known CVEs.",
  },
  {
    icon: Lock,
    title: "Secret Detection",
    description:
      "Gitleaks stops committed tokens and credentials before exposure, redacting sensitive values from logs and views.",
  },
  {
    icon: Activity,
    title: "Dynamic Testing (DAST)",
    description:
      "OWASP ZAP tests authorized staging deployments to uncover runtime security issues prior to release approval.",
  },
  {
    icon: Workflow,
    title: "Enforced CI/CD Security Gates",
    description:
      "Configurable severity policies block critical and high findings directly inside GitHub Actions pipelines.",
  },
  {
    icon: Cloud,
    title: "Gated AWS Deployments",
    description:
      "Promote approved immutable ECR image digests to EC2 with OIDC auth, health checks, and rollback support.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Source & CI",
    items: ["GitHub push", "Checkout & build", "Unit tests"],
  },
  {
    step: "02",
    title: "Shift-Left Scans",
    items: ["Semgrep SAST", "Trivy SCA", "Gitleaks secrets"],
  },
  {
    step: "03",
    title: "Container & Gate",
    items: ["Docker build", "Trivy image scan", "Policy gate"],
  },
  {
    step: "04",
    title: "Staging & DAST",
    items: ["Push to ECR", "Staging deploy", "OWASP ZAP DAST"],
  },
  {
    step: "05",
    title: "Release & Monitor",
    items: ["Manual approval", "Prod deploy", "Health & rollback"],
  },
];

const INTEGRATIONS = [
  {
    name: "GitHub Actions",
    category: "CI/CD Automation",
    description: "Verified webhooks, workflow dispatch, and status sync.",
  },
  {
    name: "Semgrep",
    category: "SAST",
    description: "Static source-code analysis with SARIF normalization.",
  },
  {
    name: "Trivy",
    category: "SCA & Containers",
    description: "Dependency, Docker image, and IaC vulnerability scanning.",
  },
  {
    name: "Gitleaks",
    category: "Secret Scanning",
    description: "Committed credential detection without exposing secrets.",
  },
  {
    name: "OWASP ZAP",
    category: "DAST",
    description: "Dynamic scanning against controlled staging environments.",
  },
  {
    name: "AWS Cloud",
    category: "Infrastructure",
    description: "EC2, ECR, S3 reports, IAM, OIDC, and CloudWatch monitoring.",
  },
];

const BENEFITS = [
  "Centralized visibility across repositories, pipelines, scans, and deployments.",
  "Real CI/CD enforcement — dashboards cannot bypass automated release gates.",
  "Workspace-scoped RBAC with ADMIN, DEVELOPER, and VIEWER roles.",
  "Immutable image digest promotion and audited risk acceptance workflows.",
  "Private S3 report archival with short-lived presigned download URLs.",
  "Clean light and dark themes designed for long engineering sessions.",
];

const FAQ_ITEMS = [
  {
    question: "How does SecureFlow run security scans?",
    answer:
      "Scans run inside isolated GitHub Actions jobs using Semgrep, Trivy, Gitleaks, and OWASP ZAP. Raw reports are normalized into findings and stored privately in S3, keeping scanner execution separate from the application server.",
  },
  {
    question: "Can developers bypass the security gate from the dashboard?",
    answer:
      "No. Security gates execute directly inside the CI/CD pipeline. Temporary exceptions require an authorized risk-acceptance workflow with mandatory justification and an expiration date, all recorded in immutable audit logs.",
  },
  {
    question: "Do I need to connect GitHub during signup?",
    answer:
      "No. Onboarding allows creating a workspace first and connecting the GitHub App whenever you are ready. Repository access is strictly limited to explicitly installed and authorized repositories.",
  },
  {
    question: "What cloud services does SecureFlow target?",
    answer:
      "SecureFlow is architected for AWS using EC2 for hosting, ECR for container images, S3 for reports, IAM with GitHub Actions OIDC (no permanent access keys), and CloudWatch for logging and monitoring.",
  },
  {
    question: "Are dashboard numbers real or mocked?",
    answer:
      "Production dashboards never display hardcoded metrics. In Phase 2, the application shell shows live backend health from /api/v1/health and clear empty states until data modules are enabled in subsequent phases.",
  },
];

export function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-sf-border">
        <div
          aria-hidden="true"
          className="sf-grid-bg pointer-events-none absolute inset-0 opacity-55 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="primary" className="mb-5">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Enterprise DevSecOps Management Platform
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-sf-text sm:text-5xl lg:text-6xl">
              Build Secure.{" "}
              <span className="bg-gradient-to-r from-sf-primary via-sf-secondary to-sf-accent bg-clip-text text-transparent">
                Deploy Confidently.
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-sf-text-secondary sm:text-lg">
              Automate security testing across your entire software development
              lifecycle.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/signup"
                className={buttonClasses({
                  variant: "primary",
                  size: "lg",
                  className: "w-full sm:w-auto",
                })}
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#features"
                className={buttonClasses({
                  variant: "outline",
                  size: "lg",
                  className: "w-full sm:w-auto",
                })}
              >
                Explore Features
              </a>
            </div>
            <p className="mt-5 text-xs text-sf-text-muted">
              Want to inspect the application layout first?{" "}
              <Link
                to="/app/overview"
                className="font-medium text-sf-primary hover:underline"
              >
                Open the Phase 2 app shell →
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Product Introduction */}
      <section
        id="about"
        className="border-b border-sf-border bg-sf-bg-subtle/60 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold tracking-wider text-sf-primary uppercase">
              Product Overview
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-sf-text sm:text-3xl">
              One centralized control plane for software security automation
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-sf-text-secondary sm:text-base">
              SecureFlow unites repository management, GitHub Actions CI/CD
              orchestration, multi-scanner vulnerability tracking, policy gates,
              and gated AWS deployments inside a modular, developer-friendly
              workspace. Built as an auditable full-stack platform — not a
              static dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* Security Challenges */}
      <section className="border-b border-sf-border py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-sf-primary uppercase">
              The Challenge
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-sf-text sm:text-3xl">
              Why teams struggle to embed security into delivery
            </h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {SECURITY_CHALLENGES.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title}>
                  <CardContent className="space-y-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-sf-danger-soft text-sf-danger">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-base font-semibold text-sf-text">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-sf-text-muted">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section
        id="features"
        className="border-b border-sf-border bg-sf-bg-subtle/60 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-sf-primary uppercase">
              Platform Features
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-sf-text sm:text-3xl">
              End-to-end DevSecOps capabilities built for modern teams
            </h2>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="transition-colors hover:border-sf-border-strong"
                >
                  <CardContent className="space-y-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-sf-accent-soft text-sf-accent-soft-text">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-base font-semibold text-sf-text">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-sf-text-muted">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* DevSecOps Workflow */}
      <section id="how-it-works" className="border-b border-sf-border py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-sf-primary uppercase">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-sf-text sm:text-3xl">
              Automated pipeline from commit to verified production release
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-5">
            {WORKFLOW_STEPS.map((stage) => (
              <div
                key={stage.step}
                className="flex flex-col rounded-xl border border-sf-border bg-sf-surface p-4 shadow-sf-card"
              >
                <span className="font-mono text-xs font-semibold text-sf-primary">
                  Stage {stage.step}
                </span>
                <h3 className="mt-1.5 text-sm font-semibold text-sf-text">
                  {stage.title}
                </h3>
                <ul className="mt-3 space-y-1.5 text-xs text-sf-text-muted">
                  {stage.items.map((entry) => (
                    <li key={entry} className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-sf-success"
                        aria-hidden="true"
                      />
                      <span>{entry}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Tools & Integrations */}
      <section className="border-b border-sf-border bg-sf-bg-subtle/60 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-sf-primary uppercase">
              Ecosystem
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-sf-text sm:text-3xl">
              Industry-standard scanners and cloud integrations
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {INTEGRATIONS.map((tool) => (
              <Card key={tool.name}>
                <CardContent className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-sf-text">
                      {tool.name}
                    </h3>
                    <Badge variant="muted">{tool.category}</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-sf-text-muted">
                    {tool.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Dashboard Preview (Structural Preview — no fake live data) */}
      <section className="border-b border-sf-border py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-sf-primary uppercase">
                Interface Preview
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-sf-text sm:text-3xl">
                Designed for clarity across dark and light modes
              </h2>
              <p className="mt-2 text-sm text-sf-text-muted">
                Structural preview of the SecureFlow application layout. Live
                workspace metrics populate automatically once connected in
                subsequent phases.
              </p>
            </div>
            <Link
              to="/app/overview"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              <span>Inspect App Shell</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-sf-border bg-sf-surface shadow-sf-pop">
            <div className="flex items-center justify-between border-b border-sf-border bg-sf-bg-subtle px-4 py-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-sf-danger/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-sf-warning/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-sf-success/70" />
              </div>
              <span className="font-mono text-[11px] text-sf-text-muted">
                /app/overview · UI Layout Preview
              </span>
              <Badge variant="muted">No sample data</Badge>
            </div>
            <div className="grid min-h-[260px] md:grid-cols-[200px_1fr]">
              <div className="hidden border-r border-sf-border bg-sf-sidebar p-4 md:block">
                <div className="space-y-3">
                  {["Workspace", "DevSecOps", "Administration"].map((group) => (
                    <div key={group} className="space-y-1.5">
                      <p className="text-[10px] font-semibold tracking-wider text-sf-text-muted uppercase">
                        {group}
                      </p>
                      <div className="space-y-1">
                        <div className="h-6 rounded-md bg-sf-accent-soft/70" />
                        <div className="h-6 rounded-md bg-sf-bg-subtle" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-4 p-5">
                <div className="grid gap-3 sm:grid-cols-4">
                  {[
                    { icon: GitBranch, label: "Projects" },
                    { icon: Activity, label: "Pipelines" },
                    { icon: ShieldCheck, label: "Open Findings" },
                    { icon: Container, label: "Deployments" },
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.label}
                        className="rounded-lg border border-sf-border bg-sf-bg p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-sf-text-muted">
                            {card.label}
                          </span>
                          <Icon className="h-3.5 w-3.5 text-sf-primary" />
                        </div>
                        <p className="mt-2 font-mono text-sm font-medium text-sf-text-muted">
                          —
                        </p>
                      </div>
                    );
                  })}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-dashed border-sf-border-strong bg-sf-bg-subtle/50 p-6 text-center">
                    <p className="text-xs font-medium text-sf-text">
                      Vulnerability Severity Distribution
                    </p>
                    <p className="mt-1 text-[11px] text-sf-text-muted">
                      Populates from real scanner findings (Phase 7–8)
                    </p>
                  </div>
                  <div className="rounded-lg border border-dashed border-sf-border-strong bg-sf-bg-subtle/50 p-6 text-center">
                    <p className="text-xs font-medium text-sf-text">
                      Pipeline Activity Timeline
                    </p>
                    <p className="mt-1 text-[11px] text-sf-text-muted">
                      Populates from verified GitHub workflow events (Phase 6)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="border-b border-sf-border bg-sf-bg-subtle/60 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold tracking-wider text-sf-primary uppercase">
                Benefits
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-sf-text sm:text-3xl">
                Built with enterprise security defaults from day one
              </h2>
              <p className="mt-3 text-sm text-sf-text-muted">
                Every workflow in SecureFlow follows least-privilege access,
                server-side enforcement, and auditable change tracking.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {BENEFITS.map((benefit) => (
                <div
                  key={benefit}
                  className="flex items-start gap-2.5 rounded-xl border border-sf-border bg-sf-surface p-4 shadow-sf-card"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-sf-success"
                    aria-hidden="true"
                  />
                  <span className="text-sm text-sf-text-secondary">
                    {benefit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ & Documentation */}
      <section id="documentation" className="py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-wider text-sf-primary uppercase">
              Documentation &amp; FAQ
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-sf-text sm:text-3xl">
              Frequently asked questions
            </h2>
          </div>

          <div className="mt-10 divide-y divide-sf-border rounded-xl border border-sf-border bg-sf-surface shadow-sf-card">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-sf-surface-hover"
                  >
                    <span className="text-sm font-semibold text-sf-text">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-sf-text-muted transition-transform",
                        isOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm leading-relaxed text-sf-text-muted">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Final CTA */}
          <div className="mt-14 rounded-2xl border border-sf-border bg-sf-surface p-8 text-center shadow-sf-card sm:p-10">
            <h3 className="text-xl font-semibold tracking-tight text-sf-text sm:text-2xl">
              Ready to explore the SecureFlow workspace?
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-sm text-sf-text-muted">
              Browse the responsive application shell and live API health status
              now, or review the authentication and onboarding UI flows.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/app/overview"
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                Open Application Shell
              </Link>
              <Link
                to="/signup"
                className={buttonClasses({ variant: "outline", size: "md" })}
              >
                View Sign Up Screen
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
