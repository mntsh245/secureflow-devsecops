import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, ExternalLink, Play } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  DataTable,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  type BadgeVariant,
  type ColumnDef,
} from "../../components/ui";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import { githubApi, type PipelineRecord } from "../../services/github";
import { workspaceApi } from "../../services/workspace";

const STATUS_BADGE: Record<PipelineRecord["status"], BadgeVariant> = {
  QUEUED: "muted",
  RUNNING: "info",
  SUCCEEDED: "success",
  FAILED: "danger",
  BLOCKED: "danger",
  CANCELLED: "warning",
};

export function PipelinesPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const {
    activeWorkspace,
    activeWorkspaceId,
    isDeveloperOrAdmin,
    isLoading: wsLoading,
  } = useWorkspace();

  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [branch, setBranch] = useState("main");
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);

  const pipelinesQuery = useQuery({
    queryKey: ["pipelines", activeWorkspaceId],
    queryFn: () => githubApi.listPipelines(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const projectsQuery = useQuery({
    queryKey: ["projects", activeWorkspaceId, "", "", ""],
    queryFn: () => workspaceApi.listProjects(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId) && dispatchOpen,
  });

  const handleDispatch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId || !projectId) return;
    setDispatchError(null);
    setIsDispatching(true);
    try {
      const result = await githubApi.dispatchPipeline(activeWorkspaceId, {
        projectId,
        branch: branch.trim() || "main",
      });
      setDispatchOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["pipelines"] });
      showToast({ variant: "success", title: result.message });
    } catch (err) {
      setDispatchError(
        err instanceof ApiError ? err.message : "Failed to dispatch workflow.",
      );
    } finally {
      setIsDispatching(false);
    }
  };

  if (wsLoading) return <LoadingState label="Loading workspace..." />;

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Pipelines"
          description="Monitor CI/CD executions synchronized from GitHub Actions."
        />
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title="Create a workspace first"
          description="Pipelines are scoped to projects inside a workspace."
          action={
            <Link to="/onboarding" className={buttonClasses()}>
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const columns: ColumnDef<PipelineRecord>[] = [
    {
      key: "name",
      header: "Pipeline",
      render: (p) => (
        <Link
          to={`/app/pipelines/${p.id}`}
          className="font-medium text-sf-text hover:text-sf-primary hover:underline"
        >
          {p.name}
        </Link>
      ),
    },
    {
      key: "project",
      header: "Project",
      render: (p) => (
        <span className="text-xs text-sf-text-secondary">{p.project.name}</span>
      ),
    },
    {
      key: "branch",
      header: "Branch / Commit",
      render: (p) => (
        <div className="font-mono text-xs">
          <span>{p.branch}</span>
          {p.commitSha && (
            <span className="ml-1.5 text-sf-text-muted">
              {p.commitSha.slice(0, 7)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "trigger",
      header: "Trigger",
      render: (p) => (
        <Badge variant="muted" className="font-mono">
          {p.triggerType}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <Badge dot variant={STATUS_BADGE[p.status]}>
          {p.status}
        </Badge>
      ),
    },
    {
      key: "duration",
      header: "Duration",
      render: (p) => (
        <span className="font-mono text-xs text-sf-text-muted">
          {p.durationMs !== null
            ? `${Math.round(p.durationMs / 1000)}s`
            : "—"}
        </span>
      ),
    },
    {
      key: "logs",
      header: "",
      className: "text-right",
      render: (p) =>
        p.logsUrl ? (
          <a
            href={p.logsUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="View workflow run on GitHub"
            className="text-sf-text-muted hover:text-sf-primary"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pipelines"
        description={`GitHub Actions runs synchronized for ${activeWorkspace.name}.`}
        badge="Phase 6 · Live"
        actions={
          isDeveloperOrAdmin ? (
            <Button
              leftIcon={<Play className="h-3.5 w-3.5" />}
              onClick={() => setDispatchOpen(true)}
            >
              Dispatch Pipeline
            </Button>
          ) : undefined
        }
      />

      {pipelinesQuery.isLoading ? (
        <LoadingState label="Loading pipelines..." />
      ) : pipelinesQuery.isError ? (
        <ErrorState
          title="Unable to load pipelines"
          onRetry={() => void pipelinesQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={pipelinesQuery.data?.pipelines ?? []}
          rowKey={(p) => p.id}
          caption="Workspace pipelines"
          emptyState={
            <EmptyState
              icon={<Activity className="h-5 w-5" />}
              title="No pipeline runs yet"
              description="Connect your GitHub App in Integrations to synchronize workflow_run webhooks or dispatch CI workflows."
              action={
                <Link
                  to="/app/integrations"
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  Open Integrations
                </Link>
              }
            />
          }
        />
      )}

      <Modal
        open={dispatchOpen}
        onClose={() => {
          setDispatchOpen(false);
          setDispatchError(null);
        }}
        title="Dispatch GitHub Actions workflow"
      >
        <form onSubmit={(e) => void handleDispatch(e)} className="space-y-4">
          {dispatchError && <Alert variant="danger">{dispatchError}</Alert>}
          <FormField id="dp-project" label="Project">
            <select
              id="dp-project"
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
            >
              <option value="">Select a project...</option>
              {(projectsQuery.data?.projects ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.repository ? ` (${p.repository.fullName})` : " (no repo)"}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="dp-branch" label="Branch or ref">
            <Input
              id="dp-branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDispatchOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isDispatching}>
              Dispatch Workflow
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
