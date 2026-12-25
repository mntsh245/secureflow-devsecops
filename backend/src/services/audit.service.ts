import type { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";

export interface RecordAuditInput {
  workspaceId?: string | null;
  actorUserId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}

/**
 * Appends an immutable audit log entry.
 * Failures are logged rather than breaking the primary user request.
 */
export async function recordAuditEvent(input: RecordAuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        workspaceId: input.workspaceId ?? null,
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        metadata: input.metadata ?? {},
        ipAddress: input.ipAddress?.slice(0, 100) ?? null,
      },
    });
  } catch (err) {
    console.error("[SecureFlow AuditLog Write Error]", err);
  }
}

export async function listAuditLogs(
  workspaceId: string,
  filter: {
    action?: string;
    resourceType?: string;
    limit?: number;
  } = {},
) {
  const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
  return prisma.auditLog.findMany({
    where: {
      workspaceId,
      ...(filter.action
        ? { action: { contains: filter.action, mode: "insensitive" } }
        : {}),
      ...(filter.resourceType ? { resourceType: filter.resourceType } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      actor: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}
