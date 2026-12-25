import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Blocks, ExternalLink, Trash2 } from "lucide-react";
import { useState } from "react";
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
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import { githubApi, type IntegrationItem } from "../../services/github";

const PROVIDER_META: Record<
  IntegrationItem["provider"],
  { name: string; description: string; phase: string }
> = {
  GITHUB: {
    name: "GitHub App",
    description:
      "Least-privilege repository access, HMAC-verified webhooks, and Actions workflow dispatch.",
    phase: "Phase 6",
  },
  AWS: {
    name: "AWS Cloud",
    description:
      "EC2 hosting, ECR image registry, S3 report archival, IAM OIDC auth, and CloudWatch.",
    phase: "Phase 9",
  },
  SEMGREP: {
    name: "Semgrep",
    description: "Static source-code analysis (SAST) running in CI workflows.",
    phase: "Phase 7",
  },
  TRIVY: {
    name: "Trivy",
    description:
      "Dependency (SCA), Docker image, and IaC vulnerability scanning.",
    phase: "Phase 7",
  },
  GITLEAKS: {
    name: "Gitleaks",
    description: "Committed credential and exposed secret detection.",
    phase: "Phase 7",
  },
  OWASP_ZAP: {
    name: "OWASP ZAP",
    description:
      "Dynamic application security testing (DAST) against staging environments.",
    phase: "Phase 10",
  },
};

export function IntegrationsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { activeWorkspace, activeWorkspaceId, isAdmin, isLoading: wsLoading } =
    useWorkspace();
  const [isConnecting, setIsConnecting] = useState(false);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);

  const integrationsQuery = useQuery({
    queryKey: ["integrations", activeWorkspaceId],
    queryFn: () => githubApi.listIntegrations(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const ghStatusQuery = useQuery({
    queryKey: ["github-status", activeWorkspaceId],
    queryFn: () => githubApi.getGitHubStatus(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const handleInstallGitHub = async () => {
    if (!activeWorkspaceId) return;
    setIsConnecting(true);
    try {
      const { installUrl } =
        await githubApi.initiateGitHubInstall(activeWorkspaceId);
      window.location.href = installUrl;
    } catch (err) {
      showToast({
        variant: "warning",
        title: "GitHub App not configured",
        description:
          err instanceof ApiError
            ? err.message
            : "Set GITHUB_APP_ID, GITHUB_APP_SLUG, and GITHUB_PRIVATE_KEY in .env.",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async (installationId: string) => {
    if (!activeWorkspaceId) return;
    setDisconnectingId(installationId);
    try {
      await githubApi.disconnectGitHubInstallation(
        activeWorkspaceId,
        installationId,
      );
      await queryClient.invalidateQueries({ queryKey: ["github-status"] });
      await queryClient.invalidateQueries({ queryKey: ["integrations"] });
      showToast({ variant: "success", title: "GitHub installation removed" });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Failed to disconnect",
        description: err instanceof ApiError ? err.message : undefined,
      });
    } finally {
      setDisconnectingId(null);
    }
  };

  if (wsLoading) return <LoadingState label="Loading workspace..." />;

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Integrations"
          description="Connect GitHub App, AWS, and security scanners."
        />
        <EmptyState
          icon={<Blocks className="h-5 w-5" />}
          title="Create a workspace first"
          description="Integrations are scoped to a workspace."
          action={
            <Link to="/onboarding" className={buttonClasses()}>
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const ghStatus = ghStatusQuery.data;
  const integrations = integrationsQuery.data?.integrations ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        description={`External services and security tools for ${activeWorkspace.name}.`}
        badge="Phase 6 · GitHub Live"
      />

      {ghStatus && !ghStatus.configured && (
        <Alert variant="info" title="GitHub App environment variables missing">
          To enable real GitHub App installation, webhooks, and workflow
          dispatch, set <code>GITHUB_APP_ID</code>, <code>GITHUB_APP_SLUG</code>
          , <code>GITHUB_PRIVATE_KEY</code>, and{" "}
          <code>GITHUB_WEBHOOK_SECRET</code> in your backend <code>.env</code>.
          No secrets are ever exposed to the frontend.
        </Alert>
      )}

      {integrationsQuery.isLoading ? (
        <LoadingState label="Loading integrations..." />
      ) : integrationsQuery.isError ? (
        <ErrorState
          title="Unable to load integrations"
          onRetry={() => void integrationsQuery.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {integrations.map((item) => {
            const meta = PROVIDER_META[item.provider];
            const isGitHub = item.provider === "GITHUB";
            const badgeVariant =
              item.status === "CONNECTED"
                ? "success"
                : item.status === "ERROR"
                  ? "danger"
                  : "muted";

            return (
              <Card key={item.provider} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{meta.name}</CardTitle>
                    <Badge dot variant={badgeVariant}>
                      {item.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <CardDescription>{meta.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-1 text-xs text-sf-text-muted">
                    <p>Phase: {meta.phase}</p>
                    <p>
                      Last sync:{" "}
                      {item.lastSyncedAt
                        ? new Date(item.lastSyncedAt).toLocaleString()
                        : "Never"}
                    </p>
                  </div>

                  {isGitHub && isAdmin && (
                    <div className="space-y-2 border-t border-sf-border pt-3">
                      {(ghStatus?.installations ?? []).map((inst) => (
                        <div
                          key={inst.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-sf-bg-subtle px-2.5 py-2 text-xs"
                        >
                          <span className="truncate font-mono text-sf-text">
                            {inst.accountLogin} ({inst.accountType})
                          </span>
                          <button
                            type="button"
                            disabled={disconnectingId === inst.id}
                            onClick={() => void handleDisconnect(inst.id)}
                            aria-label={`Disconnect ${inst.accountLogin}`}
                            className="cursor-pointer text-sf-text-muted hover:text-sf-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}

                      <Button
                        size="sm"
                        className="w-full"
                        isLoading={isConnecting}
                        disabled={!ghStatus?.configured}
                        rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                        onClick={() => void handleInstallGitHub()}
                      >
                        {ghStatus?.configured
                          ? "Connect GitHub App"
                          : "Configure .env First"}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
