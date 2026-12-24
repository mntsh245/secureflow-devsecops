import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Database,
  FolderGit2,
  GitBranch,
  Plus,
  RefreshCw,
  Rocket,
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={
          activeWorkspace
            ? `Real-time summary for ${activeWorkspace.name}.`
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
              isLoading={healthQuery.isFetching}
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
          to start managing projects, repositories, and team members.
        </Alert>
      )}

      {/* Real Workspace Metrics */}
      <section aria-labelledby="workspace-metrics-heading" className="space-y-3">
        <h2
          id="workspace-metrics-heading"
          className="text-sm font-semibold tracking-wider text-sf-text-muted uppercase"
        >
          Workspace Metrics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">
                  Total Projects
                </span>
                <FolderGit2 className="h-4 w-4 text-sf-primary" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? summary.totalProjects : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                {summary
                  ? `${summary.activeProjects} active · ${summary.archivedProjects} archived`
                  : "Create a workspace"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">
                  Repositories
                </span>
                <GitBranch className="h-4 w-4 text-sf-primary" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? summary.totalRepositories : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                Registered in workspace
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">
                  Team Members
                </span>
                <Users className="h-4 w-4 text-sf-primary" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text">
                {summary ? summary.totalMembers : "—"}
              </p>
              <p className="text-[11px] text-sf-text-muted">
                {summary
                  ? `${summary.pendingInvitations} pending invite(s)`
                  : "No workspace selected"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sf-text-muted">
                  Open Vulnerabilities
                </span>
                <ShieldAlert className="h-4 w-4 text-sf-text-muted" />
              </div>
              <p className="font-mono text-2xl font-semibold text-sf-text-muted">
                —
              </p>
              <p className="text-[11px] text-sf-text-muted">
                Enabled in Phases 7–8
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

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
                  <p className="text-xs font-medium text-sf-text-muted">
                    API Status
                  </p>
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

      {/* Recent Projects + Future Scans Empty State */}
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
                      <p className="text-xs text-sf-text-muted">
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
          <CardHeader>
            <CardTitle>Pipelines &amp; Security Scans</CardTitle>
            <CardDescription>
              GitHub Actions runs, Semgrep, Trivy, Gitleaks, and ZAP.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={<ShieldCheck className="h-5 w-5" />}
              title="No pipeline or scan activity yet"
              description="Workflow sync arrives in Phase 6 and automated security scanners arrive in Phase 7."
              action={
                <div className="flex items-center gap-2 text-xs text-sf-text-muted">
                  <Activity className="h-3.5 w-3.5" />
                  <span>Deployments arrive in Phase 10</span>
                  <Rocket className="h-3.5 w-3.5" />
                </div>
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
