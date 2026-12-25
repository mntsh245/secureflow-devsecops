import type { PipelineStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { hashToken } from "../../utils/crypto";
import { recordAuditEvent } from "../audit.service";

export function mapGitHubStatusToPipelineStatus(
  status?: string | null,
  conclusion?: string | null,
): PipelineStatus {
  const s = (status ?? "").toLowerCase();
  const c = (conclusion ?? "").toLowerCase();

  if (s === "queued" || s === "waiting" || s === "pending") {
    return "QUEUED";
  }
  if (s === "in_progress") {
    return "RUNNING";
  }
  if (s === "completed") {
    if (c === "success") return "SUCCEEDED";
    if (c === "cancelled" || c === "skipped" || c === "neutral") {
      return "CANCELLED";
    }
    if (c === "action_required") return "BLOCKED";
    return "FAILED";
  }
  return "QUEUED";
}

export interface WebhookProcessResult {
  duplicate: boolean;
  status: "processed" | "ignored" | "failed";
  eventType: string;
}

export async function processGitHubWebhook(
  deliveryId: string,
  eventType: string,
  rawBody: Buffer,
  payload: Record<string, unknown>,
): Promise<WebhookProcessResult> {
  const existing = await prisma.webhookEvent.findUnique({
    where: { deliveryId },
    select: { id: true },
  });

  if (existing) {
    return { duplicate: true, status: "ignored", eventType };
  }

  const payloadHash = hashToken(rawBody.toString("utf8"));

  await prisma.webhookEvent.create({
    data: {
      provider: "github",
      deliveryId,
      eventType,
      status: "received",
      payloadHash,
    },
  });

  try {
    let handled = false;

    if (eventType === "installation") {
      handled = await handleInstallationEvent(payload);
    } else if (eventType === "workflow_run") {
      handled = await handleWorkflowRunEvent(payload);
    } else if (eventType === "workflow_job") {
      handled = await handleWorkflowJobEvent(payload);
    } else if (eventType === "push") {
      handled = await handlePushEvent(payload);
    }

    await prisma.webhookEvent.update({
      where: { deliveryId },
      data: {
        status: handled ? "processed" : "ignored",
        processedAt: new Date(),
      },
    });

    return {
      duplicate: false,
      status: handled ? "processed" : "ignored",
      eventType,
    };
  } catch (err) {
    await prisma.webhookEvent.update({
      where: { deliveryId },
      data: {
        status: "failed",
        errorMessage:
          err instanceof Error ? err.message.slice(0, 500) : "Unknown error",
        processedAt: new Date(),
      },
    });
    throw err;
  }
}

async function handleInstallationEvent(
  payload: Record<string, unknown>,
): Promise<boolean> {
  const action = String(payload.action ?? "");
  const installation = payload.installation as { id?: number } | undefined;
  if (!installation?.id) return false;

  const installationId = BigInt(installation.id);
  if (action === "deleted") {
    const existing = await prisma.gitHubInstallation.findUnique({
      where: { installationId },
      select: { id: true, workspaceId: true },
    });
    if (!existing) return false;

    await prisma.$transaction([
      prisma.gitHubInstallation.delete({ where: { id: existing.id } }),
      prisma.integration.updateMany({
        where: { workspaceId: existing.workspaceId, provider: "GITHUB" },
        data: { status: "DISCONNECTED", lastSyncedAt: new Date() },
      }),
    ]);

    await recordAuditEvent({
      workspaceId: existing.workspaceId,
      action: "github.installation_deleted",
      resourceType: "github_installation",
      resourceId: existing.id,
      metadata: { installationId: installationId.toString() },
    });
    return true;
  }

  return false;
}

async function handlePushEvent(
  payload: Record<string, unknown>,
): Promise<boolean> {
  const repository = payload.repository as { full_name?: string } | undefined;
  const after = typeof payload.after === "string" ? payload.after : null;
  if (!repository?.full_name || !after) return false;

  const fullName = repository.full_name.toLowerCase();
  const updated = await prisma.repository.updateMany({
    where: { fullName },
    data: {
      latestCommitSha: after.slice(0, 40),
      latestCommitAt: new Date(),
    },
  });

  return updated.count > 0;
}

async function handleWorkflowRunEvent(
  payload: Record<string, unknown>,
): Promise<boolean> {
  const run = payload.workflow_run as
    | {
        id?: number;
        name?: string;
        head_branch?: string;
        head_sha?: string;
        event?: string;
        status?: string;
        conclusion?: string | null;
        html_url?: string;
        run_started_at?: string;
        updated_at?: string;
      }
    | undefined;
  const repository = payload.repository as { full_name?: string } | undefined;

  if (!run?.id || !repository?.full_name) return false;

  const fullName = repository.full_name.toLowerCase();
  const projects = await prisma.project.findMany({
    where: {
      repository: { fullName },
    },
    select: { id: true, workspaceId: true },
  });

  if (projects.length === 0) return false;

  const workflowRunId = BigInt(run.id);
  const mappedStatus = mapGitHubStatusToPipelineStatus(
    run.status,
    run.conclusion,
  );
  const startedAt = run.run_started_at ? new Date(run.run_started_at) : null;
  const completedAt =
    run.status === "completed" && run.updated_at
      ? new Date(run.updated_at)
      : null;
  const durationMs =
    startedAt && completedAt
      ? Math.max(0, completedAt.getTime() - startedAt.getTime())
      : null;

  for (const project of projects) {
    const existing = await prisma.pipeline.findFirst({
      where: { workspaceId: project.workspaceId, workflowRunId },
      select: { id: true },
    });

    if (existing) {
      await prisma.pipeline.update({
        where: { id: existing.id },
        data: {
          status: mappedStatus,
          completedAt,
          durationMs,
          logsUrl: run.html_url ?? undefined,
        },
      });
    } else {
      await prisma.pipeline.create({
        data: {
          workspaceId: project.workspaceId,
          projectId: project.id,
          name: run.name ?? "GitHub Actions Workflow",
          branch: run.head_branch ?? "main",
          commitSha: run.head_sha?.slice(0, 40) ?? null,
          triggerType: run.event ?? "push",
          status: mappedStatus,
          workflowRunId,
          startedAt,
          completedAt,
          durationMs,
          logsUrl: run.html_url ?? null,
        },
      });
    }

    await recordAuditEvent({
      workspaceId: project.workspaceId,
      action: "pipeline.synced",
      resourceType: "pipeline",
      metadata: {
        workflowRunId: workflowRunId.toString(),
        status: mappedStatus,
        repository: fullName,
      },
    });
  }

  return true;
}

async function handleWorkflowJobEvent(
  payload: Record<string, unknown>,
): Promise<boolean> {
  const job = payload.workflow_job as
    | {
        run_id?: number;
        name?: string;
        status?: string;
        conclusion?: string | null;
        started_at?: string;
        completed_at?: string;
      }
    | undefined;

  if (!job?.run_id || !job.name) return false;

  const pipelines = await prisma.pipeline.findMany({
    where: { workflowRunId: BigInt(job.run_id) },
    select: { id: true },
  });
  if (pipelines.length === 0) return false;

  const mappedStatus = mapGitHubStatusToPipelineStatus(
    job.status,
    job.conclusion,
  );
  const startedAt = job.started_at ? new Date(job.started_at) : null;
  const completedAt = job.completed_at ? new Date(job.completed_at) : null;
  const durationMs =
    startedAt && completedAt
      ? Math.max(0, completedAt.getTime() - startedAt.getTime())
      : null;

  for (const pipeline of pipelines) {
    const existingStage = await prisma.pipelineStage.findFirst({
      where: { pipelineId: pipeline.id, name: job.name },
      select: { id: true },
    });

    if (existingStage) {
      await prisma.pipelineStage.update({
        where: { id: existingStage.id },
        data: { status: mappedStatus, startedAt, completedAt, durationMs },
      });
    } else {
      const stageCount = await prisma.pipelineStage.count({
        where: { pipelineId: pipeline.id },
      });
      await prisma.pipelineStage.create({
        data: {
          pipelineId: pipeline.id,
          name: job.name,
          status: mappedStatus,
          orderIndex: stageCount + 1,
          startedAt,
          completedAt,
          durationMs,
        },
      });
    }
  }

  return true;
}
