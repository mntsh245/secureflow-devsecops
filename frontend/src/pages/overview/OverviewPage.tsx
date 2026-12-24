import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Database,
  FolderGit2,
  RefreshCw,
  Rocket,
  Server,
  ShieldAlert,
  ShieldCheck,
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
import { fetchHealthStatus } from "../../services/health";

const METRIC_CARDS = [
  {
    label: "Total Projects",
    icon: FolderGit2,
    note: "Enabled in Phase 4",
  },
  {
    label: "Pipeline Runs",
    icon: Activity,
    note: "Enabled in Phase 6",
  },
  {
    label: "Open Vulnerabilities",
    icon: ShieldAlert,
    note: "Enabled in Phase 8",
  },
  {
    label: "Successful Deployments",
    icon: Rocket,
    note: "Enabled in Phase 10",
  },
];

export function OverviewPage() {
  const { showToast } = useToast();

  const healthQuery = useQuery({
    queryKey: ["system-health"],
    queryFn: fetchHealthStatus,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const handleRefresh = async () => {
    const result = await healthQuery.refetch();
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Centralized workspace summary and live platform connectivity."
        badge="Phase 2 Shell"
        actions={
          <Button
            variant="outline"
            size="sm"
            isLoading={healthQuery.isFetching}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void handleRefresh()}
          >
            Recheck API Health
          </Button>
        }
      />

      <Alert variant="info" title="No placeholder production metrics">
        In accordance with <code>MASTER_PROJECT_SPEC.md</code>, all dashboard
        metrics use real backend data. Only live system health (
        <code>GET /api/v1/health</code>) is active in Phase 2; project,
        pipeline, vulnerability, and deployment panels display honest empty
        states until their backend phases are approved.
      </Alert>

      {/* Live Backend & Database Health */}
      <section aria-labelledby="platform-health-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="platform-health-heading"
            className="text-sm font-semibold tracking-wider text-sf-text-muted uppercase"
          >
            Live Platform Health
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
                  <Server
                    className="h-5 w-5 text-sf-primary"
                    aria-hidden="true"
                  />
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
                  <Database
                    className="h-5 w-5 text-sf-primary"
                    aria-hidden="true"
                  />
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

      {/* Honest Metric Card Shells */}
      <section aria-labelledby="workspace-metrics-heading" className="space-y-3">
        <h2
          id="workspace-metrics-heading"
          className="text-sm font-semibold tracking-wider text-sf-text-muted uppercase"
        >
          Workspace Metrics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {METRIC_CARDS.map((metric) => {
            const Icon = metric.icon;
            return (
              <Card key={metric.label}>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-sf-text-muted">
                      {metric.label}
                    </span>
                    <Icon
                      className="h-4 w-4 text-sf-text-muted"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="font-mono text-2xl font-semibold text-sf-text-muted">
                    —
                  </p>
                  <p className="text-[11px] text-sf-text-muted">{metric.note}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Empty States for Future Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Projects</CardTitle>
            <CardDescription>
              Projects connected to your active workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={<FolderGit2 className="h-5 w-5" />}
              title="No projects yet"
              description="Workspace and project management will be connected to PostgreSQL in Phase 4."
              action={
                <Link
                  to="/app/projects"
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  Open Projects Shell
                </Link>
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Latest Security Scans</CardTitle>
            <CardDescription>
              Semgrep, Trivy, Gitleaks, and OWASP ZAP executions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={<ShieldCheck className="h-5 w-5" />}
              title="No security scans recorded"
              description="Automated CI/CD security scanning and finding ingestion arrive in Phases 7–8."
              action={
                <Link
                  to="/app/scans"
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  Open Scans Shell
                </Link>
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
