import { Settings, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  buttonClasses,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  LoadingState,
  PageHeader,
} from "../../components/ui";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import { workspaceApi } from "../../services/workspace";

const POLICY_FLAGS = [
  {
    key: "blockCritical",
    label: "Block Critical vulnerabilities",
    description: "Fail the CI/CD security gate on any Critical finding.",
  },
  {
    key: "blockHigh",
    label: "Block High vulnerabilities",
    description: "Fail the CI/CD security gate on any High finding.",
  },
  {
    key: "warnMedium",
    label: "Warn on Medium vulnerabilities",
    description: "Report Medium findings as warnings without blocking.",
  },
  {
    key: "reportLow",
    label: "Report Low vulnerabilities",
    description: "Record Low findings for tracking and trend reports.",
  },
  {
    key: "blockSecrets",
    label: "Block exposed secrets",
    description: "Fail the pipeline if Gitleaks detects committed credentials.",
  },
  {
    key: "blockFailedTests",
    label: "Block failed unit tests",
    description: "Prevent deployment if automated tests fail.",
  },
] as const;

export function SettingsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    activeWorkspace,
    activeWorkspaceId,
    isAdmin,
    isLoading,
    refreshWorkspaces,
    setActiveWorkspaceId,
  } = useWorkspace();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [policy, setPolicy] = useState({
    blockCritical: true,
    blockHigh: true,
    warnMedium: true,
    reportLow: true,
    blockSecrets: true,
    blockFailedTests: true,
  });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!activeWorkspace) return;
    setName(activeWorkspace.name);
    setSlug(activeWorkspace.slug);
    if (activeWorkspace.securityPolicy) {
      setPolicy({
        blockCritical: activeWorkspace.securityPolicy.blockCritical,
        blockHigh: activeWorkspace.securityPolicy.blockHigh,
        warnMedium: activeWorkspace.securityPolicy.warnMedium,
        reportLow: activeWorkspace.securityPolicy.reportLow,
        blockSecrets: activeWorkspace.securityPolicy.blockSecrets,
        blockFailedTests: activeWorkspace.securityPolicy.blockFailedTests,
      });
    }
  }, [activeWorkspace]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId) return;
    setSaveError(null);
    setIsSaving(true);
    try {
      await workspaceApi.updateWorkspace(activeWorkspaceId, {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        securityPolicy: policy,
      });
      await refreshWorkspaces();
      showToast({ variant: "success", title: "Workspace settings saved" });
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not save settings.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!activeWorkspaceId || !activeWorkspace) return;
    setIsDeleting(true);
    try {
      await workspaceApi.deleteWorkspace(activeWorkspaceId);
      setActiveWorkspaceId(null);
      await refreshWorkspaces();
      showToast({ variant: "info", title: "Workspace deleted" });
      navigate("/app/overview", { replace: true });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Failed to delete workspace",
        description: err instanceof ApiError ? err.message : undefined,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) return <LoadingState label="Loading settings..." />;

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Workspace details and security policy configuration."
        />
        <EmptyState
          icon={<Settings className="h-5 w-5" />}
          title="No workspace selected"
          description="Create a workspace to manage settings and security policies."
          action={
            <Link to="/onboarding" className={buttonClasses()}>
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description={`Configuration and security policies for ${activeWorkspace.name}.`}
        badge={activeWorkspace.role}
      />

      {!isAdmin && (
        <Alert variant="info">
          You have <strong>{activeWorkspace.role}</strong> access. Only
          workspace <strong>ADMIN</strong> members can edit settings or delete
          this workspace.
        </Alert>
      )}

      <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
        {saveError && <Alert variant="danger">{saveError}</Alert>}

        <Card>
          <CardHeader>
            <CardTitle>Workspace Details</CardTitle>
            <CardDescription>
              Update display name and unique URL slug.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid max-w-2xl gap-4 sm:grid-cols-2">
            <FormField id="set-ws-name" label="Workspace name">
              <Input
                id="set-ws-name"
                value={name}
                disabled={!isAdmin}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </FormField>
            <FormField id="set-ws-slug" label="Slug">
              <Input
                id="set-ws-slug"
                value={slug}
                disabled={!isAdmin}
                onChange={(e) => setSlug(e.target.value)}
                required
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security Policies</CardTitle>
            <CardDescription>
              Stored in PostgreSQL and enforced by CI/CD security gates starting
              in Phase 7.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-sf-border">
            {POLICY_FLAGS.map((flag) => (
              <label
                key={flag.key}
                className="flex cursor-pointer items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium text-sf-text">
                    {flag.label}
                  </p>
                  <p className="text-xs text-sf-text-muted">
                    {flag.description}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={policy[flag.key]}
                  disabled={!isAdmin}
                  onChange={(e) =>
                    setPolicy((prev) => ({
                      ...prev,
                      [flag.key]: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 shrink-0 accent-sf-primary"
                />
              </label>
            ))}
          </CardContent>
        </Card>

        {isAdmin && (
          <div className="flex justify-end">
            <Button type="submit" isLoading={isSaving}>
              Save Settings
            </Button>
          </div>
        )}
      </form>

      {isAdmin && (
        <Card className="border-sf-danger/30">
          <CardHeader>
            <CardTitle className="text-sf-danger">Delete Workspace</CardTitle>
            <CardDescription>
              Permanently deletes this workspace along with all projects,
              repositories, memberships, and invitations.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-w-md space-y-3">
            <FormField
              id="delete-ws-confirm"
              label={`Type "${activeWorkspace.name}" to confirm`}
            >
              <Input
                id="delete-ws-confirm"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder={activeWorkspace.name}
              />
            </FormField>
            <Button
              variant="danger"
              disabled={deleteConfirmName !== activeWorkspace.name}
              isLoading={isDeleting}
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => void handleDeleteWorkspace()}
            >
              Delete Workspace Permanently
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
