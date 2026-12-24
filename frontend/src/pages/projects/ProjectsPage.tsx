import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  FolderGit2,
  GitBranch,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  CardContent,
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
  type Project,
} from "../../services/workspace";

export function ProjectsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { activeWorkspace, activeWorkspaceId, isAdmin, isLoading: wsLoading } =
    useWorkspace();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [envFilter, setEnvFilter] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newEnv, setNewEnv] = useState("development");
  const [newBranch, setNewBranch] = useState("main");
  const [newRepoId, setNewRepoId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const projectsQuery = useQuery({
    queryKey: [
      "projects",
      activeWorkspaceId,
      search.trim(),
      statusFilter,
      envFilter,
    ],
    queryFn: () =>
      workspaceApi.listProjects(activeWorkspaceId!, {
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        environment: envFilter || undefined,
      }),
    enabled: Boolean(activeWorkspaceId),
  });

  const reposQuery = useQuery({
    queryKey: ["repositories", activeWorkspaceId],
    queryFn: () => workspaceApi.listRepositories(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId) && createOpen,
  });

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ["projects"] });
    await queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    await queryClient.invalidateQueries({ queryKey: ["workspace-summary"] });
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId) return;
    setFormError(null);
    setIsCreating(true);
    try {
      await workspaceApi.createProject(activeWorkspaceId, {
        name: newName.trim(),
        description: newDesc.trim() || null,
        environment: newEnv,
        defaultBranch: newBranch.trim() || "main",
        repositoryId: newRepoId || null,
      });
      setCreateOpen(false);
      setNewName("");
      setNewDesc("");
      setNewEnv("development");
      setNewBranch("main");
      setNewRepoId("");
      await invalidateAll();
      showToast({ variant: "success", title: "Project created" });
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Could not create project.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleArchive = async (project: Project) => {
    if (!activeWorkspaceId) return;
    try {
      const nextStatus = project.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
      await workspaceApi.updateProject(activeWorkspaceId, project.id, {
        status: nextStatus,
      });
      await invalidateAll();
      showToast({
        variant: "success",
        title:
          nextStatus === "ARCHIVED" ? "Project archived" : "Project restored",
      });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Failed to update project",
        description: err instanceof ApiError ? err.message : undefined,
      });
    }
  };

  const handleDelete = async () => {
    if (!activeWorkspaceId || !deleteTarget) return;
    setIsDeleting(true);
    try {
      await workspaceApi.deleteProject(activeWorkspaceId, deleteTarget.id);
      setDeleteTarget(null);
      await invalidateAll();
      showToast({ variant: "success", title: "Project deleted" });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Failed to delete project",
        description: err instanceof ApiError ? err.message : undefined,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  if (wsLoading) {
    return <LoadingState label="Loading workspace..." />;
  }

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Projects"
          description="Create and manage software projects inside a workspace."
        />
        <EmptyState
          icon={<FolderGit2 className="h-5 w-5" />}
          title="Create a workspace first"
          description="Projects belong to a workspace. Run the quick onboarding wizard to create one."
          action={
            <Link to="/onboarding" className={buttonClasses()}>
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const projects = projectsQuery.data?.projects ?? [];

  const columns: ColumnDef<Project>[] = [
    {
      key: "name",
      header: "Project",
      render: (p) => (
        <div>
          <Link
            to={`/app/projects/${p.id}`}
            className="font-medium text-sf-text hover:text-sf-primary hover:underline"
          >
            {p.name}
          </Link>
          {p.description && (
            <p className="max-w-xs truncate text-xs text-sf-text-muted">
              {p.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "repository",
      header: "Repository",
      render: (p) =>
        p.repository ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-xs">
            <GitBranch className="h-3.5 w-3.5 text-sf-text-muted" />
            {p.repository.fullName}
          </span>
        ) : (
          <span className="text-xs text-sf-text-muted">Not linked</span>
        ),
    },
    {
      key: "environment",
      header: "Environment",
      render: (p) => (
        <Badge variant="muted" className="capitalize">
          {p.environment}
        </Badge>
      ),
    },
    {
      key: "branch",
      header: "Branch",
      render: (p) => (
        <code className="text-xs text-sf-text-secondary">
          {p.defaultBranch}
        </code>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <Badge dot variant={p.status === "ACTIVE" ? "success" : "muted"}>
          {p.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (p) => (
        <div className="inline-flex items-center gap-1">
          <Link
            to={`/app/projects/${p.id}`}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            Open
          </Link>
          {isAdmin && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleToggleArchive(p)}
                aria-label={`${p.status === "ACTIVE" ? "Archive" : "Restore"} ${p.name}`}
              >
                <Archive className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleteTarget(p)}
                aria-label={`Delete ${p.name}`}
              >
                <Trash2 className="h-3.5 w-3.5 text-sf-danger" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description={`Software projects in ${activeWorkspace.name}.`}
        badge={activeWorkspace.role}
        actions={
          isAdmin ? (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setCreateOpen(true)}
            >
              New Project
            </Button>
          ) : undefined
        }
      />

      {/* Filters & View Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-sf-text-muted"
              aria-hidden="true"
            />
            <Input
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Search projects"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-10 rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </select>
          <select
            value={envFilter}
            onChange={(e) => setEnvFilter(e.target.value)}
            aria-label="Filter by environment"
            className="h-10 rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
          >
            <option value="">All environments</option>
            <option value="development">Development</option>
            <option value="staging">Staging</option>
            <option value="production">Production</option>
          </select>
        </div>

        <div className="inline-flex rounded-lg border border-sf-border bg-sf-surface p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("cards")}
            aria-label="Card view"
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md ${
              viewMode === "cards"
                ? "bg-sf-accent-soft text-sf-accent-soft-text"
                : "text-sf-text-muted hover:text-sf-text"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Table view"
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md ${
              viewMode === "table"
                ? "bg-sf-accent-soft text-sf-accent-soft-text"
                : "text-sf-text-muted hover:text-sf-text"
            }`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {projectsQuery.isLoading ? (
        <LoadingState label="Loading projects..." />
      ) : projectsQuery.isError ? (
        <ErrorState
          title="Unable to load projects"
          onRetry={() => void projectsQuery.refetch()}
        />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 className="h-5 w-5" />}
          title="No projects found"
          description={
            search || statusFilter || envFilter
              ? "No projects match your current filters."
              : "Create your first project to organize repositories, pipelines, scans, and deployments."
          }
          action={
            isAdmin && !search && !statusFilter && !envFilter ? (
              <Button
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setCreateOpen(true)}
              >
                Create Project
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === "table" ? (
        <DataTable
          columns={columns}
          data={projects}
          rowKey={(p) => p.id}
          caption="Workspace projects"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Card key={p.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/app/projects/${p.id}`}
                    className="text-base font-semibold text-sf-text hover:text-sf-primary hover:underline"
                  >
                    {p.name}
                  </Link>
                  <Badge
                    dot
                    variant={p.status === "ACTIVE" ? "success" : "muted"}
                  >
                    {p.status}
                  </Badge>
                </div>
                <p className="line-clamp-2 flex-1 text-sm text-sf-text-muted">
                  {p.description || "No description provided."}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-sf-text-secondary">
                  <Badge variant="muted" className="capitalize">
                    {p.environment}
                  </Badge>
                  <code className="rounded bg-sf-bg-subtle px-1.5 py-0.5">
                    {p.defaultBranch}
                  </code>
                  {p.repository && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-sf-text-muted">
                      <GitBranch className="h-3 w-3" />
                      {p.repository.fullName}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-sf-border pt-3">
                  <Link
                    to={`/app/projects/${p.id}`}
                    className="text-xs font-medium text-sf-primary hover:underline"
                  >
                    View details →
                  </Link>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleToggleArchive(p)}
                        aria-label={`${p.status === "ACTIVE" ? "Archive" : "Restore"} ${p.name}`}
                        className="cursor-pointer rounded p-1 text-sf-text-muted hover:bg-sf-bg-subtle hover:text-sf-text"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Delete ${p.name}`}
                        className="cursor-pointer rounded p-1 text-sf-text-muted hover:bg-sf-danger-soft hover:text-sf-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setFormError(null);
        }}
        title="Create new project"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          {formError && <Alert variant="danger">{formError}</Alert>}
          <FormField id="proj-name" label="Project name">
            <Input
              id="proj-name"
              placeholder="Payments API"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </FormField>
          <FormField id="proj-desc" label="Description (optional)">
            <Input
              id="proj-desc"
              placeholder="Core billing and invoicing microservice"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="proj-env" label="Environment">
              <select
                id="proj-env"
                value={newEnv}
                onChange={(e) => setNewEnv(e.target.value)}
                className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
              >
                <option value="development">Development</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </FormField>
            <FormField id="proj-branch" label="Default branch">
              <Input
                id="proj-branch"
                value={newBranch}
                onChange={(e) => setNewBranch(e.target.value)}
                required
              />
            </FormField>
          </div>
          <FormField id="proj-repo" label="Repository (optional)">
            <select
              id="proj-repo"
              value={newRepoId}
              onChange={(e) => setNewRepoId(e.target.value)}
              className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
            >
              <option value="">No repository linked yet</option>
              {(reposQuery.data?.repositories ?? []).map((repo) => (
                <option key={repo.id} value={repo.id}>
                  {repo.fullName} ({repo.visibility})
                </option>
              ))}
            </select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isCreating}>
              Create Project
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete project"
      >
        <div className="space-y-4">
          <p className="text-sm text-sf-text-secondary">
            Permanently delete <strong>{deleteTarget?.name}</strong>? This
            action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={isDeleting}
              onClick={() => void handleDelete()}
            >
              Delete Project
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
