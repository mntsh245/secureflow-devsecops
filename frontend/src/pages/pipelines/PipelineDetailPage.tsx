import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Badge,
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
import { useWorkspace } from "../../context/WorkspaceContext";
import { githubApi } from "../../services/github";

export function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeWorkspaceId } = useWorkspace();

  const detailQuery = useQuery({
    queryKey: ["pipeline", activeWorkspaceId, id],
    queryFn: () => githubApi.getPipeline(activeWorkspaceId!, id!),
    enabled: Boolean(activeWorkspaceId && id),
  });

  if (detailQuery.isLoading) {
    return <LoadingState label="Loading pipeline execution..." />;
  }

  if (detailQuery.isError || !detailQuery.data?.pipeline) {
    return (
      <ErrorState
        title="Pipeline not found"
        onRetry={() => navigate("/app/pipelines")}
      />
    );
  }

  const pipeline = detailQuery.data.pipeline;

  return (
    <div className="space-y-6">
      <PageHeader
        title={pipeline.name}
        description={`Project: ${pipeline.project.name} · Branch: ${pipeline.branch}`}
        badge={pipeline.status}
        actions={
          <div className="flex items-center gap-2">
            {pipeline.logsUrl && (
              <a
                href={pipeline.logsUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <span>GitHub Logs</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <Link
              to="/app/pipelines"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Pipelines</span>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent>
            <p className="text-xs text-sf-text-muted">Trigger</p>
            <p className="mt-1 font-mono text-sm font-semibold text-sf-text">
              {pipeline.triggerType}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs text-sf-text-muted">Commit</p>
            <p className="mt-1 font-mono text-sm font-semibold text-sf-text">
              {pipeline.commitSha ? pipeline.commitSha.slice(0, 7) : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs text-sf-text-muted">Duration</p>
            <p className="mt-1 font-mono text-sm font-semibold text-sf-text">
              {pipeline.durationMs !== null
                ? `${Math.round(pipeline.durationMs / 1000)}s`
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs text-sf-text-muted">Started</p>
            <p className="mt-1 text-xs font-medium text-sf-text">
              {pipeline.startedAt
                ? new Date(pipeline.startedAt).toLocaleString()
                : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pipeline Stages</CardTitle>
          <CardDescription>
            Synchronized from GitHub Actions workflow_job events.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pipeline.stages.length === 0 ? (
            <EmptyState
              icon={<ArrowLeft className="h-5 w-5" />}
              title="No stage records yet"
              description="Stage execution details populate automatically as GitHub Actions sends workflow_job webhooks."
            />
          ) : (
            <ul className="divide-y divide-sf-border">
              {pipeline.stages.map((stage) => (
                <li
                  key={stage.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-sf-text">
                      {stage.orderIndex}. {stage.name}
                    </p>
                    {stage.logSummary && (
                      <p className="text-xs text-sf-text-muted">
                        {stage.logSummary}
                      </p>
                    )}
                  </div>
                  <Badge variant="muted">{stage.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
