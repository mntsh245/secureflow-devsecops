import { ArrowRight, CheckCircle2, GitBranch, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  FormField,
  Input,
  Logo,
  ThemeToggle,
} from "../../components/ui";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import {
  workspaceApi,
  type RepositoryVisibility,
} from "../../services/workspace";

const STEPS = [
  { number: 1, title: "Workspace" },
  { number: 2, title: "GitHub App" },
  { number: 3, title: "Repository" },
  { number: 4, title: "Complete" },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setActiveWorkspaceId, refreshWorkspaces } = useWorkspace();

  const [step, setStep] = useState(1);
  const [createdWorkspaceId, setCreatedWorkspaceId] = useState<string | null>(
    null,
  );
  const [createdWorkspaceName, setCreatedWorkspaceName] = useState("");

  // Step 1: Workspace
  const [wsName, setWsName] = useState("");
  const [wsSlug, setWsSlug] = useState("");
  const [wsError, setWsError] = useState<string | null>(null);
  const [isCreatingWs, setIsCreatingWs] = useState(false);

  // Step 3: Optional repository registration
  const [repoOwner, setRepoOwner] = useState("");
  const [repoName, setRepoName] = useState("");
  const [repoVisibility, setRepoVisibility] =
    useState<RepositoryVisibility>("PRIVATE");
  const [repoBranch, setRepoBranch] = useState("main");
  const [repoError, setRepoError] = useState<string | null>(null);
  const [isConnectingRepo, setIsConnectingRepo] = useState(false);
  const [connectedRepoName, setConnectedRepoName] = useState<string | null>(
    null,
  );

  const handleCreateWorkspace = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setWsError(null);
    if (wsName.trim().length < 2) {
      setWsError("Workspace name must be at least 2 characters.");
      return;
    }

    setIsCreatingWs(true);
    try {
      const result = await workspaceApi.createWorkspace({
        name: wsName.trim(),
        ...(wsSlug.trim() ? { slug: wsSlug.trim().toLowerCase() } : {}),
      });
      setCreatedWorkspaceId(result.workspace.id);
      setCreatedWorkspaceName(result.workspace.name);
      setActiveWorkspaceId(result.workspace.id);
      await refreshWorkspaces();
      showToast({
        variant: "success",
        title: "Workspace created",
        description: `${result.workspace.name} is ready.`,
      });
      setStep(2);
    } catch (err) {
      setWsError(
        err instanceof ApiError ? err.message : "Could not create workspace.",
      );
    } finally {
      setIsCreatingWs(false);
    }
  };

  const handleAddRepository = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!createdWorkspaceId) return;
    setRepoError(null);

    if (!repoOwner.trim() || !repoName.trim()) {
      setRepoError("Enter both the repository owner and name, or skip this step.");
      return;
    }

    setIsConnectingRepo(true);
    try {
      const result = await workspaceApi.connectRepository(createdWorkspaceId, {
        owner: repoOwner.trim(),
        name: repoName.trim(),
        visibility: repoVisibility,
        defaultBranch: repoBranch.trim() || "main",
      });
      setConnectedRepoName(result.repository.fullName);
      await refreshWorkspaces();
      showToast({
        variant: "success",
        title: "Repository added",
        description: result.repository.fullName,
      });
      setStep(4);
    } catch (err) {
      setRepoError(
        err instanceof ApiError ? err.message : "Could not register repository.",
      );
    } finally {
      setIsConnectingRepo(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-sf-bg text-sf-text">
      <header className="flex h-16 items-center justify-between border-b border-sf-border bg-sf-topbar px-4 sm:px-6">
        <Link to="/" aria-label="SecureFlow homepage">
          <Logo size="sm" />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/app/overview"
            className="text-xs font-medium text-sf-text-muted hover:text-sf-text"
          >
            Skip to dashboard
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12">
        {/* Stepper */}
        <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Onboarding steps">
          {STEPS.map((item) => {
            const active = item.number === step;
            const done = item.number < step;
            return (
              <li
                key={item.number}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-center",
                  active
                    ? "border-sf-primary bg-sf-accent-soft text-sf-accent-soft-text"
                    : done
                      ? "border-sf-success/30 bg-sf-success-soft text-sf-success-text"
                      : "border-sf-border bg-sf-surface text-sf-text-muted",
                )}
              >
                <span className="font-mono text-xs font-semibold">
                  {done ? "✓" : `0${item.number}`}
                </span>
                <span className="text-[11px] font-medium">{item.title}</span>
              </li>
            );
          })}
        </ol>

        <Card>
          {step === 1 && (
            <>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-xl">Create your workspace</CardTitle>
                  <Badge variant="primary">Step 1 of 4</Badge>
                </div>
                <CardDescription>
                  Workspaces isolate projects, repositories, team roles, and
                  security policies.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => void handleCreateWorkspace(e)}
                  className="space-y-4"
                >
                  {wsError && <Alert variant="danger">{wsError}</Alert>}
                  <FormField id="ws-name" label="Workspace name">
                    <Input
                      id="ws-name"
                      placeholder="Acme Security Team"
                      value={wsName}
                      onChange={(e) => setWsName(e.target.value)}
                      required
                    />
                  </FormField>
                  <FormField
                    id="ws-slug"
                    label="Workspace slug (optional)"
                    helperText="Lowercase letters, numbers, and hyphens only."
                  >
                    <Input
                      id="ws-slug"
                      placeholder="acme-security"
                      value={wsSlug}
                      onChange={(e) => setWsSlug(e.target.value)}
                    />
                  </FormField>
                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      isLoading={isCreatingWs}
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Create Workspace &amp; Continue
                    </Button>
                  </div>
                </form>
              </CardContent>
            </>
          )}

          {step === 2 && (
            <>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-xl">Connect GitHub App</CardTitle>
                  <Badge variant="muted">Step 2 of 4 · Optional</Badge>
                </div>
                <CardDescription>
                  GitHub App installation keeps repository access strictly
                  limited to explicitly authorized repositories.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert variant="info" title="GitHub App OAuth ships in Phase 6">
                  Per <code>MASTER_PROJECT_SPEC.md</code>, GitHub integration is
                  optional during onboarding. Automated installation, HMAC
                  webhooks, and workflow dispatch will activate in Phase 6.
                </Alert>
                <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-between">
                  <Button variant="outline" onClick={() => setStep(4)}>
                    Finish Later
                  </Button>
                  <Button
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    onClick={() => setStep(3)}
                  >
                    Continue to Repositories
                  </Button>
                </div>
              </CardContent>
            </>
          )}

          {step === 3 && (
            <>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-xl">Register a repository</CardTitle>
                  <Badge variant="muted">Step 3 of 4 · Optional</Badge>
                </div>
                <CardDescription>
                  Optionally record your first GitHub repository inside{" "}
                  <strong>{createdWorkspaceName}</strong>.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => void handleAddRepository(e)}
                  className="space-y-4"
                >
                  {repoError && <Alert variant="danger">{repoError}</Alert>}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField id="repo-owner" label="Owner / Organization">
                      <Input
                        id="repo-owner"
                        placeholder="acme-org"
                        value={repoOwner}
                        onChange={(e) => setRepoOwner(e.target.value)}
                      />
                    </FormField>
                    <FormField id="repo-name" label="Repository name">
                      <Input
                        id="repo-name"
                        placeholder="payments-api"
                        value={repoName}
                        onChange={(e) => setRepoName(e.target.value)}
                      />
                    </FormField>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField id="repo-visibility" label="Visibility">
                      <select
                        id="repo-visibility"
                        value={repoVisibility}
                        onChange={(e) =>
                          setRepoVisibility(
                            e.target.value as RepositoryVisibility,
                          )
                        }
                        className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
                      >
                        <option value="PRIVATE">Private</option>
                        <option value="PUBLIC">Public</option>
                        <option value="INTERNAL">Internal</option>
                      </select>
                    </FormField>
                    <FormField id="repo-branch" label="Default branch">
                      <Input
                        id="repo-branch"
                        value={repoBranch}
                        onChange={(e) => setRepoBranch(e.target.value)}
                      />
                    </FormField>
                  </div>
                  <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-between">
                    <Button variant="outline" onClick={() => setStep(4)}>
                      Skip for now
                    </Button>
                    <Button
                      type="submit"
                      isLoading={isConnectingRepo}
                      leftIcon={<GitBranch className="h-4 w-4" />}
                    >
                      Add Repository &amp; Finish
                    </Button>
                  </div>
                </form>
              </CardContent>
            </>
          )}

          {step === 4 && (
            <>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-xl">Setup complete</CardTitle>
                  <Badge variant="success">Step 4 of 4</Badge>
                </div>
                <CardDescription>
                  Your workspace is configured and ready for projects and team
                  members.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-sf-success/25 bg-sf-success-soft p-4 text-sm text-sf-success-text">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div className="space-y-1">
                    <p className="font-semibold">{createdWorkspaceName}</p>
                    <p className="text-xs opacity-90">
                      You have the <strong>ADMIN</strong> role. Default security
                      policies have been initialized.
                      {connectedRepoName
                        ? ` Repository ${connectedRepoName} is linked.`
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <Link
                    to="/app/projects"
                    className={buttonClasses({ variant: "outline" })}
                  >
                    Create First Project
                  </Link>
                  <Button
                    leftIcon={<ShieldCheck className="h-4 w-4" />}
                    onClick={() => navigate("/app/overview", { replace: true })}
                  >
                    Open Overview
                  </Button>
                </div>
              </CardContent>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
