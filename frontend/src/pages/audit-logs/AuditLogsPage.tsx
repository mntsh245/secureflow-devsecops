import { useQuery } from "@tanstack/react-query";
import { ScrollText, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  buttonClasses,
  DataTable,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  type ColumnDef,
} from "../../components/ui";
import { useWorkspace } from "../../context/WorkspaceContext";
import { platformApi, type AuditLogEntry } from "../../services/platform";

export function AuditLogsPage() {
  const { activeWorkspace, activeWorkspaceId, isAdmin, isLoading: wsLoading } =
    useWorkspace();
  const [actionFilter, setActionFilter] = useState("");
  const [resourceFilter, setResourceFilter] = useState("");

  const logsQuery = useQuery({
    queryKey: [
      "audit-logs",
      activeWorkspaceId,
      actionFilter.trim(),
      resourceFilter,
    ],
    queryFn: () =>
      platformApi.listAuditLogs(activeWorkspaceId!, {
        action: actionFilter.trim() || undefined,
        resourceType: resourceFilter || undefined,
        limit: 100,
      }),
    enabled: Boolean(activeWorkspaceId) && isAdmin,
  });

  if (wsLoading) return <LoadingState label="Loading workspace..." />;

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Audit Logs"
          description="Immutable trail of workspace security and administrative events."
        />
        <EmptyState
          icon={<ScrollText className="h-5 w-5" />}
          title="Create a workspace first"
          description="Audit logs are scoped per workspace."
          action={
            <Link to="/onboarding" className={buttonClasses()}>
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Audit Logs"
          description={`Activity history for ${activeWorkspace.name}.`}
          badge={activeWorkspace.role}
        />
        <Alert variant="warning" title="Administrator access required">
          Audit logs are restricted to workspace <strong>ADMIN</strong> members
          and are enforced server-side.
        </Alert>
      </div>
    );
  }

  const columns: ColumnDef<AuditLogEntry>[] = [
    {
      key: "time",
      header: "Timestamp",
      render: (row) => (
        <span className="font-mono text-xs whitespace-nowrap text-sf-text-muted">
          {new Date(row.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      render: (row) => <Badge variant="primary">{row.action}</Badge>,
    },
    {
      key: "actor",
      header: "Actor",
      render: (row) =>
        row.actor ? (
          <div>
            <p className="text-xs font-medium text-sf-text">{row.actor.name}</p>
            <p className="text-[11px] text-sf-text-muted">{row.actor.email}</p>
          </div>
        ) : (
          <span className="text-xs text-sf-text-muted">System</span>
        ),
    },
    {
      key: "resource",
      header: "Resource",
      render: (row) => (
        <code className="text-xs text-sf-text-secondary">
          {row.resourceType}
          {row.resourceId ? `:${row.resourceId.slice(0, 8)}` : ""}
        </code>
      ),
    },
    {
      key: "ip",
      header: "IP Address",
      render: (row) => (
        <span className="font-mono text-xs text-sf-text-muted">
          {row.ipAddress ?? "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description={`Append-only event log for ${activeWorkspace.name}.`}
        badge="ADMIN · Live"
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-sf-text-muted"
            aria-hidden="true"
          />
          <Input
            placeholder="Filter by action (e.g. project.created)"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="pl-9"
            aria-label="Filter audit logs by action"
          />
        </div>
        <select
          value={resourceFilter}
          onChange={(e) => setResourceFilter(e.target.value)}
          aria-label="Filter by resource type"
          className="h-10 rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
        >
          <option value="">All resources</option>
          <option value="workspace">workspace</option>
          <option value="project">project</option>
          <option value="repository">repository</option>
          <option value="workspace_member">workspace_member</option>
          <option value="finding">finding</option>
        </select>
      </div>

      {logsQuery.isLoading ? (
        <LoadingState label="Loading audit logs..." />
      ) : logsQuery.isError ? (
        <ErrorState
          title="Unable to load audit logs"
          onRetry={() => void logsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={logsQuery.data?.auditLogs ?? []}
          rowKey={(row) => row.id}
          caption="Workspace audit logs"
          emptyState={
            <EmptyState
              icon={<ScrollText className="h-5 w-5" />}
              title="No audit events recorded yet"
              description="Workspace, project, repository, team, and finding mutations are automatically logged here."
            />
          }
        />
      )}
    </div>
  );
}
