import { useQuery } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  buttonClasses,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  type BadgeVariant,
  type ColumnDef,
} from "../../components/ui";
import { useWorkspace } from "../../context/WorkspaceContext";
import {
  securityApi,
  type FindingRecord,
  type FindingSeverity,
} from "../../services/security";

const SEVERITY_BADGE: Record<FindingSeverity, BadgeVariant> = {
  CRITICAL: "danger",
  HIGH: "danger",
  MEDIUM: "warning",
  LOW: "info",
  INFO: "muted",
};

export function VulnerabilitiesPage() {
  const { activeWorkspace, activeWorkspaceId, isLoading: wsLoading } =
    useWorkspace();
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [scanner, setScanner] = useState("");

  const findingsQuery = useQuery({
    queryKey: ["findings", activeWorkspaceId, severity, status, scanner],
    queryFn: () =>
      securityApi.listFindings(activeWorkspaceId!, {
        severity: severity || undefined,
        status: status || undefined,
        scanner: scanner || undefined,
      }),
    enabled: Boolean(activeWorkspaceId),
  });

  if (wsLoading) return <LoadingState label="Loading workspace..." />;

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader title="Vulnerabilities" description="Track and remediate findings." />
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="Create a workspace first"
          description="Findings are scoped to a workspace."
          action={<Link to="/onboarding" className={buttonClasses()}>Start Onboarding</Link>}
        />
      </div>
    );
  }

  const columns: ColumnDef<FindingRecord>[] = [
    {
      key: "title",
      header: "Finding",
      render: (f) => (
        <Link
          to={`/app/vulnerabilities/${f.id}`}
          className="font-medium text-sf-text hover:text-sf-primary hover:underline"
        >
          {f.title}
        </Link>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      render: (f) => (
        <Badge dot variant={SEVERITY_BADGE[f.severity]}>
          {f.severity}
        </Badge>
      ),
    },
    {
      key: "scanner",
      header: "Scanner",
      render: (f) => <span className="font-mono text-xs">{f.scanner}</span>,
    },
    {
      key: "project",
      header: "Project",
      render: (f) => <span className="text-xs">{f.project.name}</span>,
    },
    {
      key: "target",
      header: "File / Package",
      render: (f) => (
        <code className="text-xs text-sf-text-muted">
          {f.packageName ?? f.filePath ?? "—"}
        </code>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (f) => <Badge variant="muted">{f.status.replace(/_/g, " ")}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vulnerabilities"
        description={`Deduplicated security findings for ${activeWorkspace.name}.`}
        badge="Phase 8"
      />

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          aria-label="Filter by severity"
          className="h-10 rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
        >
          <option value="">All severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
          <option value="INFO">Informational</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
          className="h-10 rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="ACCEPTED_RISK">Accepted Risk</option>
        </select>
        <select
          value={scanner}
          onChange={(e) => setScanner(e.target.value)}
          aria-label="Filter by scanner"
          className="h-10 rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
        >
          <option value="">All scanners</option>
          <option value="semgrep">Semgrep</option>
          <option value="trivy">Trivy</option>
          <option value="gitleaks">Gitleaks</option>
          <option value="owasp-zap">OWASP ZAP</option>
        </select>
      </div>

      {findingsQuery.isLoading ? (
        <LoadingState label="Loading vulnerabilities..." />
      ) : findingsQuery.isError ? (
        <ErrorState
          title="Unable to load findings"
          onRetry={() => void findingsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={findingsQuery.data?.findings ?? []}
          rowKey={(f) => f.id}
          caption="Security findings"
          emptyState={
            <EmptyState
              icon={<ShieldAlert className="h-5 w-5" />}
              title="No vulnerabilities recorded"
              description="Findings populate automatically from ingested Semgrep, Trivy, Gitleaks, and OWASP ZAP reports."
            />
          }
        />
      )}
    </div>
  );
}
