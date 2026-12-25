import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Database,
  FolderGit2,
  GitBranch,
  Plus,
  RefreshCw,
  Rocket,
  ScrollText,
  Server,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "../../components/ui";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { fetchHealthStatus } from "../../services/health";
import { workspaceApi } from "../../services/workspace";

const SEVERITY_BARS = [
  { key: "CRITICAL", label: "Critical", barClass: "bg-sf-danger" },
  { key: "HIGH", label: "High", barClass: "bg-sf-warning" },
  { key: "MEDIUM", label: "Medium", barClass: "bg-sf-secondary" },
  { key: "LOW", label: "Low", barClass: "bg-sf-info" },
  { key: "INFO", label: "Info", barClass: "bg-sf-text-muted" },
] as const;

export function OverviewPage() {
  const { showToast } = useToast();
  const {
    activeWorkspace,
    activeWorkspaceId,
    isLoading: wsLoading,
  } = useWorkspace();

  const healthQuery = useQuery({
    queryKey: ["system-health"],
    queryFn: fetchHealthStatus,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const summaryQuery = useQuery({
    queryKey: ["workspace-summary", activeWorkspaceId],
    queryFn: () => workspaceApi.getSummary(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const handleRefresh = async () => {
    const result = await healthQuery.refetch();
    if (activeWorkspaceId) {
      await summaryQuery.refetch();
    }
    if (result.isError) {
      showToast({
        variant: "danger",
        title: "Health check failed",
        description: "Could not reach /api/v1/health.",
      });
    } else if (result.data?.database === "connected") {
      showToast({
        variant: "success",
        title: "Backend & database healthy",
        description: "GET /api/v1/health returned connected status.",
      });
    } else {
      showToast({
        variant: "warning",
        title: "API reachable, database disconnected",
        description: "Verify Docker PostgreSQL and DATABASE_URL in .env.",
      });
    }
  };

  const summary = summaryQuery.data?.summary;
  const maxSeverityCount = summary
    ? Math.max(1, ...Object.values(summary.severityDistribution))
    : 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={
          activeWorkspace
            ? `Real-time security and delivery metrics for ${activeWorkspace.name}.`
            : "Centralized workspace summary and live platform connectivity."
        }
        badge={activeWorkspace?.role ?? "No Workspace"}
        actions={
          <div className="flex items-center gap-2">
            {!activeWorkspace && !wsLoading && (
              <Link
                to="/onboarding"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create Workspace</span>
              </Link>
            )}
            <Button
              variant="outline"
              size="sm"
              isLoading={healthQuery.isFetching || summaryQuery.isFetching}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void handleRefresh()}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {!activeWorkspace && !wsLoading && (
        <Alert variant="info" title="Set up your first workspace">
          Create a workspace using the{" "}
          <Link to="/onboarding" className="font-semibold underline">
            guided onboarding wizard
          </Link>{" "}
          to start managing projects, repositories, and security scans.
        </Alert>
      )}

      {/* Primary KPI Cards (Real PostgreSQL Data) */}
      <section aria-labelledby="workspace-metrics-heading" className="space-y-3">
        <h2
          id="workspace-metrics-heading"
          className="text-sm font-semibold tracking-wider text-sf-text-muted uppercase"
        >
          Workspace Metrics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Card>
            <CardContent className="space-y-1.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">Projects</span>
                <FolderGit2 className="h-4 w-4 text-sf-primary" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? summary.totalProjects : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                {summary ? `${summary.activeProjects} active` : "No workspace"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-1.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">Pipelines</span>
                <Activity className="h-4 w-4 text-sf-primary" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? summary.totalPipelineRuns : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                {summary && summary.pipelineSuccessRate !== null
                  ? `${summary.pipelineSuccessRate}% success rate`
                  : "No runs yet"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-1.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">Open Vulns</span>
                <ShieldAlert className="h-4 w-4 text-sf-warning" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? summary.openVulnerabilities : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                Open &amp; in progress
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-1.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">Critical</span>
                <ShieldAlert className="h-4 w-4 text-sf-danger" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? summary.criticalVulnerabilities : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                Blocking findings
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-1.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">Deployments</span>
                <Rocket className="h-4 w-4 text-sf-success" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? summary.successfulDeployments : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                Succeeded releases
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-1.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">Team / Repos</span>
                <Users className="h-4 w-4 text-sf-primary" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? `${summary.totalMembers}/${summary.totalRepositories}` : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                Members / repositories
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Severity Distribution + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Vulnerability Severity Distribution</CardTitle>
            <CardDescription>
              Active findings grouped by severity across workspace projects.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!summary || summary.openVulnerabilities === 0 ? (
              <EmptyState
                icon={<ShieldCheck className="h-5 w-5" />}
                title="No open vulnerabilities"
                description="Ingest scan results from Semgrep, Trivy, Gitleaks, or OWASP ZAP to visualize severity distribution."
              />
            ) : (
              <div className="space-y-3">
                {SEVERITY_BARS.map(({ key, label, barClass }) => {
                  const count = summary.severityDistribution[key];
                  const pct = Math.round((count / maxSeverityCount) * 100);
                  return (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-sf-text-secondary">
                          {label}
                        </span>
                        <span className="font-mono text-sf-text">{count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-sf-bg-subtle">
                        <div
                          className={`h-full rounded-full ${barClass}`}
                          style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                Latest workspace events recorded in audit logs.
              </CardDescription>
            </div>
            {activeWorkspace && (
              <Link
                to="/app/audit-logs"
                className="text-xs font-medium text-sf-primary hover:underline"
              >
                Audit logs
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {!summary || summary.recentActivities.length === 0 ? (
              <EmptyState
                icon={<ScrollText className="h-5 w-5" />}
                title="No activity yet"
                description="Project, repository, team, scan, and deployment events appear here automatically."
              />
            ) : (
              <ul className="divide-y divide-sf-border">
                {summary.recentActivities.map((act) => (
                  <li
                    key={act.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Badge variant="muted">{act.action}</Badge>
                      <p className="mt-0.5 text-xs text-sf-text-muted">
                        {act.actor?.name ?? "System"} · {act.resourceType}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] whitespace-nowrap text-sf-text-muted">
                      {new Date(act.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Projects + Latest Scans */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>
                Latest projects in your active workspace.
              </CardDescription>
            </div>
            {activeWorkspace && (
              <Link
                to="/app/projects"
                className="text-xs font-medium text-sf-primary hover:underline"
              >
                View all
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {!summary || summary.recentProjects.length === 0 ? (
              <EmptyState
                icon={<FolderGit2 className="h-5 w-5" />}
                title="No projects yet"
                description="Create your first project to organize repositories and security scans."
                action={
                  <Link
                    to={activeWorkspace ? "/app/projects" : "/onboarding"}
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                  >
                    {activeWorkspace ? "Go to Projects" : "Create Workspace"}
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-sf-border">
                {summary.recentProjects.map((project) => (
                  <li
                    key={project.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/app/projects/${project.id}`}
                        className="truncate text-sm font-medium text-sf-text hover:text-sf-primary hover:underline"
                      >
                        {project.name}
                      </Link>
                      <p className="inline-flex items-center gap-1 text-xs text-sf-text-muted">
                        <GitBranch className="h-3 w-3" />
                        {project.repository?.fullName ?? "No repository linked"}
                      </p>
                    </div>
                    <Badge variant="muted" className="capitalize">
                      {project.environment}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Latest Security Scans</CardTitle>
              <CardDescription>
                Most recent SAST, SCA, secret, container, and DAST runs.
              </CardDescription>
            </div>
            {activeWorkspace && (
              <Link
                to="/app/scans"
                className="text-xs font-medium text-sf-primary hover:underline"
              >
                View all
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {!summary || summary.latestScans.length === 0 ? (
              <EmptyState
                icon={<ShieldCheck className="h-5 w-5" />}
                title="No security scans yet"
                description="Scans ingested via GitHub Actions workflows appear here."
              />
            ) : (
              <ul className="divide-y divide-sf-border">
                {summary.latestScans.map((scan) => (
                  <li
                    key={scan.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-sf-text">
                        {scan.type} · <span className="font-mono text-xs">{scan.scanner}</span>
                      </p>
                      <p className="text-xs text-sf-text-muted">
                        {scan.project.name} · {scan._count.findings} finding(s)
                      </p>
                    </div>
                    <Badge variant={scan.status === "COMPLETED" ? "success" : "muted"}>
                      {scan.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Live Backend & Database Health */}
      <section aria-labelledby="platform-health-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="platform-health-heading"
            className="text-sm font-semibold tracking-wider text-sf-text-muted uppercase"
          >
            Platform Health
          </h2>
          <code className="text-xs text-sf-text-muted">GET /api/v1/health</code>
        </div>

        {healthQuery.isLoading ? (
          <LoadingState label="Checking backend API and PostgreSQL connectivity..." />
        ) : healthQuery.isError ? (
          <ErrorState
            title="Backend API unreachable"
            description="Start the Express backend on port 5000 (npm run dev:backend) and retry."
            onRetry={() => void handleRefresh()}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-sf-text-muted">API Status</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-sf-text">
                    {healthQuery.data?.status}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Server className="h-5 w-5 text-sf-primary" />
                  <Badge
                    dot
                    variant={
                      healthQuery.data?.status === "ok" ? "success" : "warning"
                    }
                  >
                    {healthQuery.data?.status === "ok" ? "Healthy" : "Degraded"}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-sf-text-muted">
                    PostgreSQL Database
                  </p>
                  <p className="mt-1 font-mono text-lg font-semibold text-sf-text">
                    {healthQuery.data?.database}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Database className="h-5 w-5 text-sf-primary" />
                  <Badge
                    dot
                    variant={
                      healthQuery.data?.database === "connected"
                        ? "success"
                        : "danger"
                    }
                  >
                    {healthQuery.data?.database === "connected"
                      ? "Connected"
                      : "Disconnected"}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex h-full flex-col justify-between gap-2">
                <p className="text-xs font-medium text-sf-text-muted">
                  Server Timestamp
                </p>
                <p className="font-mono text-sm font-medium break-all text-sf-text">
                  {healthQuery.data?.timestamp}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </section>
    </div>
  );
}
