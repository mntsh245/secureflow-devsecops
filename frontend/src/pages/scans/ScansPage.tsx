import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  buttonClasses,
  Card,
  CardContent,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  type ColumnDef,
} from "../../components/ui";
import { useWorkspace } from "../../context/WorkspaceContext";
import { securityApi, type ScanRecord } from "../../services/security";

const SCANNER_CATEGORIES = [
  { type: "SAST", tool: "Semgrep", description: "Static source-code analysis" },
  { type: "SCA", tool: "Trivy", description: "Dependency CVE detection" },
  { type: "SECRETS", tool: "Gitleaks", description: "Exposed credential scan" },
  { type: "CONTAINER", tool: "Trivy", description: "Docker image scanning" },
  { type: "DAST", tool: "OWASP ZAP", description: "Staging dynamic testing" },
];

export function ScansPage() {
  const { activeWorkspace, activeWorkspaceId, isLoading: wsLoading } =
    useWorkspace();
  const [typeFilter, setTypeFilter] = useState("");

  const scansQuery = useQuery({
    queryKey: ["scans", activeWorkspaceId, typeFilter],
    queryFn: () =>
      securityApi.listScans(activeWorkspaceId!, {
        type: typeFilter || undefined,
      }),
    enabled: Boolean(activeWorkspaceId),
  });

  if (wsLoading) return <LoadingState label="Loading workspace..." />;

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader title="Security Scans" description="Automated CI/CD security scans." />
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="Create a workspace first"
          description="Security scans are scoped to workspace projects."
          action={<Link to="/onboarding" className={buttonClasses()}>Start Onboarding</Link>}
        />
      </div>
    );
  }

  const columns: ColumnDef<ScanRecord>[] = [
    {
      key: "type",
      header: "Type",
      render: (s) => <Badge variant="primary">{s.type}</Badge>,
    },
    {
      key: "scanner",
      header: "Scanner",
      render: (s) => <span className="font-mono text-xs">{s.scanner}</span>,
    },
    {
      key: "project",
      header: "Project",
      render: (s) => <span className="text-xs">{s.project.name}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (s) => (
        <Badge
          dot
          variant={
            s.status === "COMPLETED"
              ? "success"
              : s.status === "FAILED"
                ? "danger"
                : "info"
          }
        >
          {s.status}
        </Badge>
      ),
    },
    {
      key: "findings",
      header: "Findings",
      render: (s) => <span className="font-mono text-xs">{s._count.findings}</span>,
    },
    {
      key: "duration",
      header: "Duration",
      render: (s) => (
        <span className="font-mono text-xs text-sf-text-muted">
          {s.durationMs !== null ? `${Math.round(s.durationMs / 1000)}s` : "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Scans"
        description={`SAST, SCA, secret, container, and DAST executions for ${activeWorkspace.name}.`}
        badge="Phase 7"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {SCANNER_CATEGORIES.map((cat) => (
          <Card key={cat.type}>
            <CardContent className="space-y-1 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-sf-primary">
                  {cat.type}
                </span>
                <Badge variant="muted">{cat.tool}</Badge>
              </div>
              <p className="text-xs text-sf-text-muted">{cat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Alert variant="info" title="Scan ingestion endpoint">
        GitHub Actions workflows in <code>.github/workflows/security-scan.yml</code>{" "}
        execute scanners off-server and post normalized results to{" "}
        <code>POST /api/v1/internal/scan-results</code>.
      </Alert>

      <div className="flex items-center gap-2">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter scans by type"
          className="h-10 rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
        >
          <option value="">All scan types</option>
          {SCANNER_CATEGORIES.map((c) => (
            <option key={c.type} value={c.type}>
              {c.type} ({c.tool})
            </option>
          ))}
        </select>
      </div>

      {scansQuery.isLoading ? (
        <LoadingState label="Loading security scans..." />
      ) : scansQuery.isError ? (
        <ErrorState
          title="Unable to load scans"
          onRetry={() => void scansQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={scansQuery.data?.scans ?? []}
          rowKey={(s) => s.id}
          caption="Security scans"
          emptyState={
            <EmptyState
              icon={<ShieldCheck className="h-5 w-5" />}
              title="No scans ingested yet"
              description="Run the Security Scan GitHub Actions workflow or post normalized scanner output to /api/v1/internal/scan-results."
            />
          }
        />
      )}
    </div>
  );
}
