import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { recordAuditEvent } from "./audit.service";

export async function dispatchDeployment(
  workspaceId: string,
  actorUserId: string,
  input: {
    projectId: string;
    environment: "development" | "staging" | "production";
    imageDigest: string;
    imageTag?: string;
  },
  ipAddress?: string,
) {
  const project = await prisma.project.findFirst({
    where: { id: input.projectId, workspaceId },
    select: { id: true, name: true },
  });
  if (!project) {
    throw new AppError("Project not found", 404, "NOT_FOUND");
  }

  // Production deployments always require explicit ADMIN approval before rollout.
  const initialStatus =
    input.environment === "production" ? "PENDING_APPROVAL" : "APPROVED";

  const deployment = await prisma.deployment.create({
    data: {
      workspaceId,
      projectId: project.id,
      environment: input.environment,
      imageTag: input.imageTag ?? input.imageDigest.slice(7, 19),
      imageDigest: input.imageDigest,
      status: initialStatus,
      ...(initialStatus === "APPROVED"
        ? { approvedById: actorUserId, approvedAt: new Date() }
        : {}),
    },
    include: {
      project: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
    },
  });

  await recordAuditEvent({
    workspaceId,
    actorUserId,
    action: "deployment.dispatched",
    resourceType: "deployment",
    resourceId: deployment.id,
    metadata: {
      projectId: project.id,
      environment: input.environment,
      imageDigest: input.imageDigest,
      status: initialStatus,
    },
    ipAddress,
  });

  return deployment;
}

export async function approveDeployment(
  workspaceId: string,
  deploymentId: string,
  actorUserId: string,
  ipAddress?: string,
) {
  const existing = await prisma.deployment.findFirst({
    where: { id: deploymentId, workspaceId },
  });
  if (!existing) {
    throw new AppError("Deployment not found", 404, "NOT_FOUND");
  }
  if (existing.status !== "PENDING_APPROVAL") {
    throw new AppError(
      `Only PENDING_APPROVAL deployments can be approved (current: ${existing.status})`,
      400,
      "INVALID_STATE",
    );
  }

  const updated = await prisma.deployment.update({
    where: { id: deploymentId },
    data: {
      status: "APPROVED",
      approvedById: actorUserId,
      approvedAt: new Date(),
    },
    include: {
      project: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
    },
  });

  await recordAuditEvent({
    workspaceId,
    actorUserId,
    action: "deployment.approved",
    resourceType: "deployment",
    resourceId: deploymentId,
    metadata: {
      environment: existing.environment,
      imageDigest: existing.imageDigest,
    },
    ipAddress,
  });

  return updated;
}

export async function rollbackDeployment(
  workspaceId: string,
  deploymentId: string,
  actorUserId: string,
  ipAddress?: string,
) {
  const current = await prisma.deployment.findFirst({
    where: { id: deploymentId, workspaceId },
  });
  if (!current) {
    throw new AppError("Deployment not found", 404, "NOT_FOUND");
  }

  const previous = await prisma.deployment.findFirst({
    where: {
      workspaceId,
      projectId: current.projectId,
      environment: current.environment,
      id: { not: current.id },
      status: { in: ["APPROVED", "SUCCEEDED"] },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!previous) {
    throw new AppError(
      "No previous approved deployment digest found for rollback",
      400,
      "NO_ROLLBACK_TARGET",
    );
  }

  const [_, rollback] = await prisma.$transaction([
    prisma.deployment.update({
      where: { id: current.id },
      data: { status: "ROLLED_BACK" },
    }),
    prisma.deployment.create({
      data: {
        workspaceId,
        projectId: current.projectId,
        environment: current.environment,
        imageTag: previous.imageTag,
        imageDigest: previous.imageDigest,
        status: "APPROVED",
        rollbackFromId: current.id,
        approvedById: actorUserId,
        approvedAt: new Date(),
      },
      include: {
        project: { select: { id: true, name: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  await recordAuditEvent({
    workspaceId,
    actorUserId,
    action: "deployment.rollback_created",
    resourceType: "deployment",
    resourceId: rollback.id,
    metadata: {
      rolledBackFromId: current.id,
      restoredDigest: previous.imageDigest,
    },
    ipAddress,
  });

  return rollback;
}
