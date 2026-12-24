import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeft,
  GitBranch,
  Rocket,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
  cn,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  PageHeader,
} from "../../components/ui";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import { workspaceApi } from "../../services/workspace";

type TabKey =
  | "overview"
  | "repository"
  | "pipelines"
  | "security"
  | "deployments"
  | "settings";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "repository", label: "Repository" },
  { key: "pipelines", label: "Pipelines" },
  { key: "security", label: "Security" },
  { key: "deployments", label: "Deployments" },
  { key: "settings", label: "Settings" },
];

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { activeWorkspaceId, isAdmin } = useWorkspace();

  const [tab, setTab] = useState<TabKey>("overview");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [environment, setEnvironment] = useState("development");
  const [defaultBranch, setDefaultBranch] = useState("main");
  const [repositoryId, setRepositoryId] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const projectQuery = useQuery({
    queryKey: ["project", activeWorkspaceId, id],
    queryFn: () => workspaceApi.getProject(activeWorkspaceId!, id!),
    enabled: Boolean(activeWorkspaceId && id),
  });

  const reposQuery = useQuery({
    queryKey: ["repositories", activeWorkspaceId],
    queryFn: () => workspaceApi.listRepositories(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  useEffect(() => {
    const project = projectQuery.data?.project;
    if (!project) return;
    setName(project.name);
    setDescription(project.description ?? "");
    setEnvironment(project.environment);
    setDefaultBranch(project.defaultBranch);
    setRepositoryId(project.repositoryId ?? "");
  }, [projectQuery.data?.project]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["project"] });
    await queryClient.invalidateQueries({ queryKey: ["projects"] });
    await queryClient.invalidateQueries({ queryKey: ["workspace-summary"] });
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId || !id) return;
    setSaveError(null);
    setIsSaving(true);
    try {
      await workspaceApi.updateProject(activeWorkspaceId, id, {
        name: name.trim(),
        description: description.trim() || null,
        environment,
        defaultBranch: defaultBranch.trim() || "main",
        repositoryId: repositoryId || null,
      });
      await invalidate();
      showToast({ variant: "success", title: "Project settings saved" });
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save changes.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeWorkspaceId || !id) return;
    setIsDeleting(true);
    try {
      await workspaceApi.deleteProject(activeWorkspaceId, id);
      await invalidate();
      showToast({ variant: "success", title: "Project deleted" });
      navigate("/app/projects", { replace: true });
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

  if (projectQuery.isLoading) {
    return <LoadingState label="Loading project details..." />;
  }

  if (projectQuery.isError || !projectQuery.data?.project) {
    return (
      <ErrorState
        title="Project not found"
        description="It may have been deleted or belongs to a different workspace."
        onRetry={() => navigate("/app/projects")}
      />
    );
  }

  const project = projectQuery.data.project;

  return (
    <div className="space-y-6">
      <PageHeader
        title={project.name}
        description={project.description || "No description provided."}
        badge={project.status}
        actions={
          <Link
            to="/app/projects"
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Projects</span>
          </Link>
        }
      />

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Project sections"
        className="flex gap-1 overflow-x-auto border-b border-sf-border"
      >
        {TABS.map((item) => (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={cn(
              "cursor-pointer border-b-2 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
              tab === item.key
                ? "border-sf-primary text-sf-primary"
                : "border-transparent text-sf-text-muted hover:text-sf-text",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="space-y-1">
              <p className="text-xs text-sf-text-muted">Environment</p>
              <p className="text-lg font-semibold capitalize text-sf-text">
                {project.environment}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-1">
              <p className="text-xs text-sf-text-muted">Default Branch</p>
              <p className="font-mono text-lg font-semibold text-sf-text">
                {project.defaultBranch}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-1">
              <p className="text-xs text-sf-text-muted">Created</p>
              <p className="text-sm font-medium text-sf-text">
                {new Date(project.createdAt).toLocaleString()}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "repository" && (
        <Card>
          <CardHeader>
            <CardTitle>Connected Repository</CardTitle>
            <CardDescription>
              GitHub App sync and commit metadata activate in Phase 6.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {project.repository ? (
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-sf-primary" />
                    <span className="font-mono text-sm font-semibold text-sf-text">
                      {project.repository.fullName}
                    </span>
                    <Badge variant="muted">
                      {project.repository.visibility}
                    </Badge>
                  </div>
                  <p className="text-xs text-sf-text-muted">
                    Default branch: {project.repository.defaultBranch}
                  </p>
                </div>
                {project.repository.htmlUrl && (
                  <a
                    href={project.repository.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                  >
                    Open on GitHub
                  </a>
                )}
              </div>
            ) : (
              <EmptyState
                icon={<GitBranch className="h-5 w-5" />}
                title="No repository linked"
                description="Register a repository in Repositories and link it under Project Settings."
                action={
                  <Link
                    to="/app/repositories"
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                  >
                    Go to Repositories
                  </Link>
                }
              />
            )}
          </CardContent>
        </Card>
      )}

      {tab === "pipelines" && (
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title="No pipelines yet"
          description="GitHub Actions workflow dispatch and webhook synchronization activate in Phase 6."
        />
      )}

      {tab === "security" && (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="No security scans recorded"
          description="Semgrep SAST, Trivy SCA/container, Gitleaks secret, and OWASP ZAP DAST findings activate in Phases 7–8."
        />
      )}

      {tab === "deployments" && (
        <EmptyState
          icon={<Rocket className="h-5 w-5" />}
          title="No deployments yet"
          description="Approved immutable image promotions, staging DAST, and EC2 rollbacks activate in Phase 10."
        />
      )}

      {tab === "settings" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Project Settings</CardTitle>
              <CardDescription>
                {isAdmin
                  ? "Update project metadata and linked repository."
                  : "Only workspace ADMIN members can modify project settings."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void handleSave(e)}
                className="max-w-xl space-y-4"
              >
                {saveError && <Alert variant="danger">{saveError}</Alert>}
                <FormField id="pd-name" label="Project name">
                  <Input
                    id="pd-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={!isAdmin}
                    required
                  />
                </FormField>
                <FormField id="pd-desc" label="Description">
                  <Input
                    id="pd-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={!isAdmin}
                  />
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="pd-env" label="Environment">
                    <select
                      id="pd-env"
                      value={environment}
                      disabled={!isAdmin}
                      onChange={(e) => setEnvironment(e.target.value)}
                      className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text disabled:opacity-60"
                    >
                      <option value="development">Development</option>
                      <option value="staging">Staging</option>
                      <option value="production">Production</option>
                    </select>
                  </FormField>
                  <FormField id="pd-branch" label="Default branch">
                    <Input
                      id="pd-branch"
                      value={defaultBranch}
                      disabled={!isAdmin}
                      onChange={(e) => setDefaultBranch(e.target.value)}
                    />
                  </FormField>
                </div>
                <FormField id="pd-repo" label="Linked repository">
                  <select
                    id="pd-repo"
                    value={repositoryId}
                    disabled={!isAdmin}
                    onChange={(e) => setRepositoryId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text disabled:opacity-60"
                  >
                    <option value="">No repository linked</option>
                    {(reposQuery.data?.repositories ?? []).map((repo) => (
                      <option key={repo.id} value={repo.id}>
                        {repo.fullName}
                      </option>
                    ))}
                  </select>
                </FormField>
                {isAdmin && (
                  <Button type="submit" isLoading={isSaving}>
                    Save Changes
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>

          {isAdmin && (
            <Card className="border-sf-danger/30">
              <CardHeader>
                <CardTitle className="text-sf-danger">Danger Zone</CardTitle>
                <CardDescription>
                  Permanently remove this project from the workspace.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="danger"
                  isLoading={isDeleting}
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={() => void handleDelete()}
                >
                  Delete Project
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
