import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, GitBranch, Plus, Trash2 } from "lucide-react";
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
  type ColumnDef,
} from "../../components/ui";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import {
  workspaceApi,
  type Repository,
  type RepositoryVisibility,
} from "../../services/workspace";

export function RepositoriesPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const {
    activeWorkspace,
    activeWorkspaceId,
    isAdmin,
    isDeveloperOrAdmin,
    isLoading: wsLoading,
  } = useWorkspace();

  const [addOpen, setAddOpen] = useState(false);
  const [owner, setOwner] = useState("");
  const [name, setName] = useState("");
  const [visibility, setVisibility] = useState<RepositoryVisibility>("PRIVATE");
  const [defaultBranch, setDefaultBranch] = useState("main");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<Repository | null>(
    null,
  );
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  const reposQuery = useQuery({
    queryKey: ["repositories", activeWorkspaceId],
    queryFn: () => workspaceApi.listRepositories(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["repositories"] });
    await queryClient.invalidateQueries({ queryKey: ["workspace-summary"] });
    await queryClient.invalidateQueries({ queryKey: ["workspaces"] });
  };

  const handleConnect = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId) return;
    setFormError(null);
    setIsSaving(true);
    try {
      await workspaceApi.connectRepository(activeWorkspaceId, {
        owner: owner.trim(),
        name: name.trim(),
        visibility,
        defaultBranch: defaultBranch.trim() || "main",
      });
      setAddOpen(false);
      setOwner("");
      setName("");
      setVisibility("PRIVATE");
      setDefaultBranch("main");
      await invalidate();
      showToast({ variant: "success", title: "Repository registered" });
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Could not add repository.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDisconnect = async () => {
    if (!activeWorkspaceId || !disconnectTarget) return;
    setIsDisconnecting(true);
    try {
      await workspaceApi.disconnectRepository(
        activeWorkspaceId,
        disconnectTarget.id,
      );
      setDisconnectTarget(null);
      await invalidate();
      showToast({ variant: "success", title: "Repository disconnected" });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Failed to disconnect repository",
        description: err instanceof ApiError ? err.message : undefined,
      });
    } finally {
      setIsDisconnecting(false);
    }
  };

  if (wsLoading) return <LoadingState label="Loading workspace..." />;

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Repositories"
          description="Register and manage authorized repositories."
        />
        <EmptyState
          icon={<GitBranch className="h-5 w-5" />}
          title="Create a workspace first"
          description="Repositories are scoped to a workspace."
          action={
            <Link to="/onboarding" className={buttonClasses()}>
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const repositories = reposQuery.data?.repositories ?? [];

  const columns: ColumnDef<Repository>[] = [
    {
      key: "fullName",
      header: "Repository",
      render: (r) => (
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-sf-primary" />
          <span className="font-mono text-xs font-semibold text-sf-text">
            {r.fullName}
          </span>
          {r.htmlUrl && (
            <a
              href={r.htmlUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${r.fullName} on GitHub`}
              className="text-sf-text-muted hover:text-sf-primary"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      ),
    },
    {
      key: "visibility",
      header: "Visibility",
      render: (r) => <Badge variant="muted">{r.visibility}</Badge>,
    },
    {
      key: "branch",
      header: "Default Branch",
      render: (r) => <code className="text-xs">{r.defaultBranch}</code>,
    },
    {
      key: "commit",
      header: "Latest Commit",
      render: (r) => (
        <span className="text-xs text-sf-text-muted">
          {r.latestCommitSha ?? "Syncs in Phase 6"}
        </span>
      ),
    },
    {
      key: "projects",
      header: "Linked Projects",
      render: (r) => (
        <span className="text-xs text-sf-text-secondary">
          {r._count?.projects ?? 0}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (r) =>
        isAdmin ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDisconnectTarget(r)}
            aria-label={`Disconnect ${r.fullName}`}
          >
            <Trash2 className="h-3.5 w-3.5 text-sf-danger" />
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Repositories"
        description={`Authorized repositories in ${activeWorkspace.name}.`}
        badge={activeWorkspace.role}
        actions={
          isDeveloperOrAdmin ? (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setAddOpen(true)}
            >
              Register Repository
            </Button>
          ) : undefined
        }
      />

      <Alert variant="info" title="Manual registration (Phase 4)">
        GitHub App installation OAuth, webhook verification, and automated
        commit/scan synchronization will be added in <strong>Phase 6</strong>.
        No GitHub passwords or personal tokens are stored.
      </Alert>

      {reposQuery.isLoading ? (
        <LoadingState label="Loading repositories..." />
      ) : reposQuery.isError ? (
        <ErrorState
          title="Unable to load repositories"
          onRetry={() => void reposQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={repositories}
          rowKey={(r) => r.id}
          caption="Workspace repositories"
          emptyState={
            <EmptyState
              icon={<GitBranch className="h-5 w-5" />}
              title="No repositories registered"
              description="Register a GitHub repository to link it with your projects."
              action={
                isDeveloperOrAdmin ? (
                  <Button
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => setAddOpen(true)}
                  >
                    Register Repository
                  </Button>
                ) : undefined
              }
            />
          }
        />
      )}

      <Modal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setFormError(null);
        }}
        title="Register GitHub repository"
      >
        <form onSubmit={(e) => void handleConnect(e)} className="space-y-4">
          {formError && <Alert variant="danger">{formError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="r-owner" label="Owner / Organization">
              <Input
                id="r-owner"
                placeholder="acme-org"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                required
              />
            </FormField>
            <FormField id="r-name" label="Repository name">
              <Input
                id="r-name"
                placeholder="payments-api"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="r-vis" label="Visibility">
              <select
                id="r-vis"
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as RepositoryVisibility)
                }
                className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
              >
                <option value="PRIVATE">Private</option>
                <option value="PUBLIC">Public</option>
                <option value="INTERNAL">Internal</option>
              </select>
            </FormField>
            <FormField id="r-branch" label="Default branch">
              <Input
                id="r-branch"
                value={defaultBranch}
                onChange={(e) => setDefaultBranch(e.target.value)}
                required
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Register Repository
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(disconnectTarget)}
        onClose={() => setDisconnectTarget(null)}
        title="Disconnect repository"
      >
        <div className="space-y-4">
          <p className="text-sm text-sf-text-secondary">
            Disconnect <strong>{disconnectTarget?.fullName}</strong>? Any linked
            projects will remain intact with their repository link cleared.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDisconnectTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={isDisconnecting}
              onClick={() => void handleDisconnect()}
            >
              Disconnect
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
