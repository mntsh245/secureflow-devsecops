import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Rocket, RotateCcw } from "lucide-react";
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
  securityApi,
  type DeploymentRecord,
} from "../../services/security";
import { workspaceApi } from "../../services/workspace";

export function DeploymentsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { activeWorkspace, activeWorkspaceId, isAdmin, isLoading: wsLoading } =
    useWorkspace();

  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [environment, setEnvironment] = useState("staging");
  const [imageDigest, setImageDigest] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const deploymentsQuery = useQuery({
    queryKey: ["deployments", activeWorkspaceId],
    queryFn: () => securityApi.listDeployments(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const projectsQuery = useQuery({
    queryKey: ["projects", activeWorkspaceId, "", "", ""],
    queryFn: () => workspaceApi.listProjects(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId) && dispatchOpen,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["deployments"] });

  const handleDispatch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId || !projectId) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      const result = await securityApi.dispatchDeployment(activeWorkspaceId, {
        projectId,
        environment,
        imageDigest: imageDigest.trim(),
      });
      setDispatchOpen(false);
      setImageDigest("");
      await invalidate();
      showToast({ variant: "success", title: result.message });
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Deployment request failed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (wsLoading) return <LoadingState label="Loading workspace..." />;
  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader title="Deployments" description="Manage gated AWS deployments." />
        <EmptyState
          icon={<Rocket className="h-5 w-5" />}
          title="Create a workspace first"
          description="Deployments are scoped to workspace projects."
          action={<Link to="/onboarding" className={buttonClasses()}>Start Onboarding</Link>}
        />
      </div>
    );
  }

  const columns: ColumnDef<DeploymentRecord>[] = [
    {
      key: "project",
      header: "Project",
      render: (d) => <span className="font-medium text-sf-text">{d.project.name}</span>,
    },
    {
      key: "environment",
      header: "Environment",
      render: (d) => (
        <Badge variant="muted" className="capitalize">
          {d.environment}
        </Badge>
      ),
    },
    {
      key: "digest",
      header: "Immutable Digest",
      render: (d) => (
        <code className="text-xs text-sf-text-muted">
          {d.imageDigest.slice(0, 19)}…
        </code>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (d) => (
        <Badge
          dot
          variant={
            d.status === "APPROVED" || d.status === "SUCCEEDED"
              ? "success"
              : d.status === "PENDING_APPROVAL"
                ? "warning"
                : d.status === "FAILED"
                  ? "danger"
                  : "muted"
          }
        >
          {d.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (d) => (
        <span className="text-xs text-sf-text-muted">
          {new Date(d.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (d) =>
        isAdmin ? (
          <div className="inline-flex items-center gap-1.5">
            {d.status === "PENDING_APPROVAL" && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Check className="h-3.5 w-3.5" />}
                onClick={() => {
                  if (!activeWorkspaceId) return;
                  void securityApi
                    .approveDeployment(activeWorkspaceId, d.id)
                    .then(() => {
                      void invalidate();
                      showToast({ variant: "success", title: "Deployment approved" });
                    });
                }}
              >
                Approve
              </Button>
            )}
            {(d.status === "APPROVED" || d.status === "SUCCEEDED") && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => {
                  if (!activeWorkspaceId) return;
                  void securityApi
                    .rollbackDeployment(activeWorkspaceId, d.id)
                    .then(() => {
                      void invalidate();
                      showToast({ variant: "info", title: "Rollback created" });
                    })
                    .catch((err) =>
                      showToast({
                        variant: "warning",
                        title: "Rollback unavailable",
                        description: err instanceof ApiError ? err.message : undefined,
                      }),
                    );
                }}
              >
                Rollback
              </Button>
            )}
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deployments"
        description={`Immutable image promotions and approvals for ${activeWorkspace.name}.`}
        badge="Phase 10 · Live"
        actions={
          isAdmin ? (
            <Button
              leftIcon={<Rocket className="h-4 w-4" />}
              onClick={() => setDispatchOpen(true)}
            >
              Promote Digest
            </Button>
          ) : undefined
        }
      />

      <Alert variant="info" title="Immutable digest enforcement">
        Production deployments always start as <strong>PENDING_APPROVAL</strong>{" "}
        and require an immutable <code>sha256:</code> digest promoted from
        staging. Actual EC2 rollout runs via{" "}
        <code>infrastructure/aws/ec2-deploy-script.sh</code> in GitHub Actions.
      </Alert>

      {deploymentsQuery.isLoading ? (
        <LoadingState label="Loading deployments..." />
      ) : deploymentsQuery.isError ? (
        <ErrorState
          title="Unable to load deployments"
          onRetry={() => void deploymentsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={deploymentsQuery.data?.deployments ?? []}
          rowKey={(d) => d.id}
          caption="Workspace deployments"
          emptyState={
            <EmptyState
              icon={<Rocket className="h-5 w-5" />}
              title="No deployments recorded"
              description="Promote an approved immutable sha256 image digest to track staging and production releases."
            />
          }
        />
      )}

      <Modal
        open={dispatchOpen}
        onClose={() => {
          setDispatchOpen(false);
          setFormError(null);
        }}
        title="Promote immutable image digest"
      >
        <form onSubmit={(e) => void handleDispatch(e)} className="space-y-4">
          {formError && <Alert variant="danger">{formError}</Alert>}
          <FormField id="dep-proj" label="Project">
            <select
              id="dep-proj"
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
            >
              <option value="">Select a project...</option>
              {(projectsQuery.data?.projects ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="dep-env" label="Environment">
            <select
              id="dep-env"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
            >
              <option value="development">Development</option>
              <option value="staging">Staging</option>
              <option value="production">Production (requires approval)</option>
            </select>
          </FormField>
          <FormField
            id="dep-digest"
            label="Image Digest"
            helperText="Format: sha256:<64 hex characters>"
          >
            <Input
              id="dep-digest"
              required
              placeholder="sha256:..."
              value={imageDigest}
              onChange={(e) => setImageDigest(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDispatchOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Create Deployment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
