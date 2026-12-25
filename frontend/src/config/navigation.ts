import {
  Activity,
  BarChart3,
  Blocks,
  FileCode2,
  FolderGit2,
  GitBranch,
  LayoutDashboard,
  Rocket,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  description: string;
  phase: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const APP_NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        to: "/app/overview",
        icon: LayoutDashboard,
        description:
          "Live platform health, workspace metrics, and recent security activity.",
        phase: "Phase 4 · Live",
      },
      {
        label: "Projects",
        to: "/app/projects",
        icon: FolderGit2,
        description:
          "Create, configure, archive, and inspect software projects across environments.",
        phase: "Phase 4 · Live",
      },
      {
        label: "Repositories",
        to: "/app/repositories",
        icon: GitBranch,
        description:
          "Connect authorized GitHub repositories, inspect commits, and track scans.",
        phase: "Phase 4 · Live",
      },
    ],
  },
  {
    label: "DevSecOps",
    items: [
      {
        label: "Pipelines",
        to: "/app/pipelines",
        icon: Activity,
        description:
          "Track CI/CD workflow runs, security gates, logs, and execution history.",
        phase: "Phase 6",
      },
      {
        label: "Vulnerabilities",
        to: "/app/vulnerabilities",
        icon: ShieldAlert,
        description:
          "Triage findings by severity, manage remediation status, and review risk acceptance.",
        phase: "Phase 8",
      },
      {
        label: "Security Scans",
        to: "/app/scans",
        icon: ShieldCheck,
        description:
          "Manage Semgrep SAST, Trivy SCA/container, Gitleaks secret, and OWASP ZAP DAST scans.",
        phase: "Phase 7",
      },
      {
        label: "Deployments",
        to: "/app/deployments",
        icon: Rocket,
        description:
          "Promote approved image digests across staging and production with health checks and rollback.",
        phase: "Phase 10",
      },
      {
        label: "Reports",
        to: "/app/reports",
        icon: BarChart3,
        description:
          "Generate and download security, pipeline, deployment, and trend reports in PDF, CSV, or JSON.",
        phase: "Phase 8",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        label: "Team Members",
        to: "/app/team",
        icon: Users,
        description:
          "Invite members, assign ADMIN / DEVELOPER / VIEWER roles, and manage access.",
        phase: "Phase 4 · Live",
      },
      {
        label: "Integrations",
        to: "/app/integrations",
        icon: Blocks,
        description:
          "Configure GitHub App, AWS OIDC, Semgrep, Trivy, Gitleaks, and OWASP ZAP integrations.",
        phase: "Phase 6 / Phase 9",
      },
      {
        label: "Audit Logs",
        to: "/app/audit-logs",
        icon: ScrollText,
        description:
          "Immutable trail of authentication, policy, role, scan, and deployment events.",
        phase: "Phase 5 · Live",
      },
      {
        label: "Settings",
        to: "/app/settings",
        icon: Settings,
        description:
          "Manage workspace details, security policies, notification preferences, and lifecycle.",
        phase: "Phase 4 · Live",
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        label: "Profile",
        to: "/app/profile",
        icon: UserCircle,
        description:
          "Manage account details, password changes, and active server-side sessions.",
        phase: "Phase 3 · Live",
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = APP_NAV_GROUPS.flatMap(
  (group) => group.items,
);

export const PUBLIC_NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "About", href: "/#about" },
  { label: "Documentation", href: "/#documentation" },
];

export const DOC_ICON = FileCode2;
