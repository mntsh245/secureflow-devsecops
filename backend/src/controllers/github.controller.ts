import type { Request, Response } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { recordAuditEvent } from "../services/audit.service";
import {
  buildGitHubInstallUrl,
  dispatchGitHubWorkflow,
  getGitHubAppPublicStatus,
  getInstallationMetadata,
  listInstallationRepositories,
  verifyGitHubWebhookSignature,
  verifySignedInstallState,
} from "../services/github/githubApp.service";
import { processGitHubWebhook } from "../services/github/webhook.service";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";

export const githubStatusController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const appStatus = getGitHubAppPublicStatus();
    const installations = await prisma.gitHubInstallation.findMany({
      where: { workspaceId: req.workspace!.id },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json({
      ...appStatus,
      installations: installations.map((inst) => ({
        id: inst.id,
        installationId: inst.installationId.toString(),
        accountLogin: inst.accountLogin,
        accountType: inst.accountType,
        createdAt: inst.createdAt,
      })),
    });
  },
);

export const installGitHubAppController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const installUrl = buildGitHubInstallUrl(req.workspace!.id);
    await recordAuditEvent({
      workspaceId: req.workspace!.id,
      actorUserId: req.user!.id,
      action: "github.install_initiated",
      resourceType: "integration",
      ipAddress: req.ip,
    });
    res.status(200).json({ installUrl });
  },
);

export const githubCallbackController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const installationIdRaw = req.query.installation_id;
    const state = req.query.state;

    if (
      typeof installationIdRaw !== "string" ||
      !/^\d+$/.test(installationIdRaw) ||
      typeof state !== "string"
    ) {
      throw new AppError(
        "Missing or invalid GitHub App callback parameters",
        400,
        "INVALID_CALLBACK",
      );
    }

    const { workspaceId } = verifySignedInstallState(state);
    const installationId = BigInt(installationIdRaw);
    const metadata = await getInstallationMetadata(installationId);

    const saved = await prisma.gitHubInstallation.upsert({
      where: { installationId },
      create: {
        workspaceId,
        installationId,
        accountLogin: metadata.account.login,
        accountType: metadata.account.type,
      },
      update: {
        workspaceId,
        accountLogin: metadata.account.login,
        accountType: metadata.account.type,
      },
    });

    await prisma.integration.upsert({
      where: { workspaceId_provider: { workspaceId, provider: "GITHUB" } },
      create: {
        workspaceId,
        provider: "GITHUB",
        status: "CONNECTED",
        config: {
          accountLogin: metadata.account.login,
          accountType: metadata.account.type,
        },
        lastSyncedAt: new Date(),
      },
      update: {
        status: "CONNECTED",
        config: {
          accountLogin: metadata.account.login,
          accountType: metadata.account.type,
        },
        lastSyncedAt: new Date(),
      },
    });

    await recordAuditEvent({
      workspaceId,
      action: "github.installation_connected",
      resourceType: "github_installation",
      resourceId: saved.id,
      metadata: {
        accountLogin: metadata.account.login,
        installationId: installationId.toString(),
      },
    });

    res.redirect(302, `${env.FRONTEND_URL}/app/integrations?github=connected`);
  },
);

export const githubWebhookController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    if (!env.GITHUB_WEBHOOK_SECRET) {
      throw new AppError(
        "GITHUB_WEBHOOK_SECRET is not configured",
        503,
        "INTEGRATION_NOT_CONFIGURED",
      );
    }

    const signature = req.header("x-hub-signature-256");
    const deliveryId = req.header("x-github-delivery");
    const eventType = req.header("x-github-event");

    if (!deliveryId || !eventType) {
      throw new AppError(
        "Missing required GitHub webhook headers",
        400,
        "INVALID_WEBHOOK",
      );
    }

    if (!verifyGitHubWebhookSignature(req.rawBody, signature)) {
      throw new AppError(
        "Invalid webhook signature",
        401,
        "INVALID_SIGNATURE",
      );
    }

    const result = await processGitHubWebhook(
      deliveryId,
      eventType,
      req.rawBody!,
      (req.body ?? {}) as Record<string, unknown>,
    );

    res.status(200).json(result);
  },
);

export const deleteGitHubInstallationController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const existing = await prisma.gitHubInstallation.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace!.id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError("GitHub installation not found", 404, "NOT_FOUND");
    }

    await prisma.$transaction([
      prisma.gitHubInstallation.delete({ where: { id: existing.id } }),
      prisma.integration.updateMany({
        where: { workspaceId: req.workspace!.id, provider: "GITHUB" },
        data: { status: "DISCONNECTED", lastSyncedAt: new Date() },
      }),
    ]);

    await recordAuditEvent({
      workspaceId: req.workspace!.id,
      actorUserId: req.user!.id,
      action: "github.installation_disconnected",
      resourceType: "github_installation",
      resourceId: existing.id,
      ipAddress: req.ip,
    });

    res.status(200).json({ message: "GitHub installation disconnected" });
  },
);

export const listGitHubInstallationReposController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const installation = await prisma.gitHubInstallation.findFirst({
      where: { workspaceId: req.workspace!.id },
      orderBy: { createdAt: "desc" },
    });
    if (!installation) {
      throw new AppError(
        "No GitHub App installation is connected to this workspace.",
        400,
        "GITHUB_NOT_CONNECTED",
      );
    }

    const repos = await listInstallationRepositories(
      installation.installationId,
    );
    res.status(200).json({ repositories: repos });
  },
);

export const dispatchPipelineLiveController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { projectId, branch } = req.body as {
      projectId: string;
      branch: string;
    };

    const project = await prisma.project.findFirst({
      where: { id: projectId, workspaceId: req.workspace!.id },
      include: { repository: true },
    });
    if (!project) {
      throw new AppError("Project not found", 404, "NOT_FOUND");
    }
    if (!project.repository) {
      throw new AppError(
        "Link a repository to this project before dispatching a pipeline.",
        400,
        "REPOSITORY_REQUIRED",
      );
    }

    const installation = await prisma.gitHubInstallation.findFirst({
      where: { workspaceId: req.workspace!.id },
      orderBy: { createdAt: "desc" },
    });
    if (!installation) {
      throw new AppError(
        "Connect the GitHub App before dispatching workflows.",
        503,
        "INTEGRATION_NOT_CONFIGURED",
      );
    }

    await dispatchGitHubWorkflow({
      installationId: installation.installationId,
      owner: project.repository.owner,
      repo: project.repository.name,
      workflowId: env.GITHUB_DEFAULT_WORKFLOW_ID,
      ref: branch,
    });

    const pipeline = await prisma.pipeline.create({
      data: {
        workspaceId: req.workspace!.id,
        projectId: project.id,
        name: env.GITHUB_DEFAULT_WORKFLOW_ID,
        branch,
        triggerType: "workflow_dispatch",
        status: "QUEUED",
        startedAt: new Date(),
      },
    });

    await recordAuditEvent({
      workspaceId: req.workspace!.id,
      actorUserId: req.user!.id,
      action: "pipeline.dispatched",
      resourceType: "pipeline",
      resourceId: pipeline.id,
      metadata: { projectId: project.id, branch },
      ipAddress: req.ip,
    });

    res.status(202).json({
      pipeline: {
        ...pipeline,
        workflowRunId: null,
      },
      message: "Workflow dispatch accepted by GitHub Actions",
    });
  },
);

export const internalPipelineEventSchema = z.object({
  pipelineId: z.string().uuid(),
  status: z.enum([
    "QUEUED",
    "RUNNING",
    "SUCCEEDED",
    "FAILED",
    "BLOCKED",
    "CANCELLED",
  ]),
  stageName: z.string().trim().min(1).max(120).optional(),
  logSummary: z.string().max(4000).optional(),
});

export const internalPipelineEventController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { pipelineId, status, stageName, logSummary } = req.body as z.infer<
      typeof internalPipelineEventSchema
    >;

    const pipeline = await prisma.pipeline.findUnique({
      where: { id: pipelineId },
      select: { id: true, workspaceId: true },
    });
    if (!pipeline) {
      throw new AppError("Pipeline not found", 404, "NOT_FOUND");
    }

    await prisma.pipeline.update({
      where: { id: pipelineId },
      data: {
        status,
        ...(status === "SUCCEEDED" ||
        status === "FAILED" ||
        status === "BLOCKED" ||
        status === "CANCELLED"
          ? { completedAt: new Date() }
          : {}),
      },
    });

    if (stageName) {
      const existingStage = await prisma.pipelineStage.findFirst({
        where: { pipelineId, name: stageName },
        select: { id: true },
      });
      if (existingStage) {
        await prisma.pipelineStage.update({
          where: { id: existingStage.id },
          data: { status, logSummary: logSummary ?? undefined },
        });
      } else {
        const count = await prisma.pipelineStage.count({
          where: { pipelineId },
        });
        await prisma.pipelineStage.create({
          data: {
            pipelineId,
            name: stageName,
            status,
            orderIndex: count + 1,
            logSummary: logSummary ?? null,
          },
        });
      }
    }

    res.status(200).json({ updated: true, pipelineId, status });
  },
);
