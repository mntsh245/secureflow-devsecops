import type {
  DeploymentStatus,
  FindingSeverity,
  FindingStatus,
  PipelineStatus,
  ScanStatus,
  ScanType,
} from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { recordAuditEvent } from "./audit.service";

const INTEGRATION_PROVIDERS = [
  "GITHUB",
  "AWS",
  "SEMGREP",
  "TRIVY",
  "GITLEAKS",
  "OWASP_ZAP",
] as const;

export async function listIntegrations(workspaceId: string) {
  const rows = await prisma.integration.findMany({
    where: { workspaceId },
    orderBy: { provider: "asc" },
  });

  const byProvider = new Map(rows.map((row) => [row.provider, row]));

  return INTEGRATION_PROVIDERS.map((provider) => {
    const existing = byProvider.get(provider);
    if (existing) {
      return {
        id: existing.id,
        provider: existing.provider,
        status: existing.status,
        config: existing.config,
        lastSyncedAt: existing.lastSyncedAt,
        updatedAt: existing.updatedAt,
      };
    }
    return {
      id: null,
      provider,
      status: "NOT_CONFIGURED" as const,
      config: {},
      lastSyncedAt: null,
      updatedAt: null,
    };
  });
}

function serializePipeline<T extends { workflowRunId: bigint | null }>(p: T) {
  return {
    ...p,
    workflowRunId: p.workflowRunId !== null ? p.workflowRunId.toString() : null,
  };
}

export async function listPipelines(
  workspaceId: string,
  filter: { projectId?: string; status?: PipelineStatus } = {},
) {
  const pipelines = await prisma.pipeline.findMany({
    where: {
      workspaceId,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      project: { select: { id: true, name: true, environment: true } },
    },
  });
  return pipelines.map(serializePipeline);
}

export async function getPipelineById(workspaceId: string, pipelineId: string) {
  const pipeline = await prisma.pipeline.findFirst({
    where: { id: pipelineId, workspaceId },
    include: {
      project: { select: { id: true, name: true, environment: true } },
      stages: { orderBy: { orderIndex: "asc" } },
      scans: {
        select: { id: true, type: true, scanner: true, status: true },
      },
    },
  });
  if (!pipeline) {
    throw new AppError("Pipeline not found", 404, "NOT_FOUND");
  }
  return serializePipeline(pipeline);
}

export async function listScans(
  workspaceId: string,
  filter: { projectId?: string; type?: ScanType; status?: ScanStatus } = {},
) {
  return prisma.scan.findMany({
    where: {
      workspaceId,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.type ? { type: filter.type } : {}),
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      project: { select: { id: true, name: true } },
      _count: { select: { findings: true } },
    },
  });
}

export async function getScanById(workspaceId: string, scanId: string) {
  const scan = await prisma.scan.findFirst({
    where: { id: scanId, workspaceId },
    include: {
      project: { select: { id: true, name: true } },
      _count: { select: { findings: true } },
    },
  });
  if (!scan) {
    throw new AppError("Scan not found", 404, "NOT_FOUND");
  }
  return scan;
}

export async function listScanFindings(workspaceId: string, scanId: string) {
  const scan = await prisma.scan.findFirst({
    where: { id: scanId, workspaceId },
    select: { id: true },
  });
  if (!scan) {
    throw new AppError("Scan not found", 404, "NOT_FOUND");
  }

  return prisma.finding.findMany({
    where: { scanId, workspaceId },
    orderBy: [{ severity: "asc" }, { detectedAt: "desc" }],
  });
}

export async function listFindings(
  workspaceId: string,
  filter: {
    projectId?: string;
    severity?: FindingSeverity;
    status?: FindingStatus;
    scanner?: string;
    category?: string;
  } = {},
) {
  return prisma.finding.findMany({
    where: {
      workspaceId,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.severity ? { severity: filter.severity } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.scanner ? { scanner: filter.scanner } : {}),
      ...(filter.category ? { category: filter.category } : {}),
    },
    orderBy: [{ severity: "asc" }, { detectedAt: "desc" }],
    take: 200,
    include: {
      project: { select: { id: true, name: true } },
    },
  });
}

export async function getFindingById(workspaceId: string, findingId: string) {
  const finding = await prisma.finding.findFirst({
    where: { id: findingId, workspaceId },
    include: {
      project: { select: { id: true, name: true } },
      scan: { select: { id: true, type: true, scanner: true, completedAt: true } },
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: { changedBy: { select: { id: true, name: true, email: true } } },
      },
      riskAcceptedBy: { select: { id: true, name: true, email: true } },
    },
  });
  if (!finding) {
    throw new AppError("Finding not found", 404, "NOT_FOUND");
  }
  return finding;
}

export async function updateFindingStatus(
  workspaceId: string,
  findingId: string,
  actorUserId: string,
  input: { status: "OPEN" | "IN_PROGRESS" | "RESOLVED"; note?: string },
  ipAddress?: string,
) {
  const existing = await prisma.finding.findFirst({
    where: { id: findingId, workspaceId },
    select: { id: true, status: true, title: true },
  });
  if (!existing) {
    throw new AppError("Finding not found", 404, "NOT_FOUND");
  }

  const [updated] = await prisma.$transaction([
    prisma.finding.update({
      where: { id: findingId },
      data: { status: input.status },
    }),
    prisma.findingStatusHistory.create({
      data: {
        findingId,
        changedById: actorUserId,
        fromStatus: existing.status,
        toStatus: input.status,
        note: input.note ?? null,
      },
    }),
  ]);

  await recordAuditEvent({
    workspaceId,
    actorUserId,
    action: "finding.status_updated",
    resourceType: "finding",
    resourceId: findingId,
    metadata: { from: existing.status, to: input.status, title: existing.title },
    ipAddress,
  });

  return updated;
}

export async function acceptFindingRisk(
  workspaceId: string,
  findingId: string,
  actorUserId: string,
  input: { justification: string; expiresAt: string },
  ipAddress?: string,
) {
  const existing = await prisma.finding.findFirst({
    where: { id: findingId, workspaceId },
    select: { id: true, status: true, title: true, severity: true },
  });
  if (!existing) {
    throw new AppError("Finding not found", 404, "NOT_FOUND");
  }

  const expiresAt = new Date(input.expiresAt);
  const [updated] = await prisma.$transaction([
    prisma.finding.update({
      where: { id: findingId },
      data: {
        status: "ACCEPTED_RISK",
        riskJustification: input.justification,
        riskAcceptedById: actorUserId,
        riskExpiresAt: expiresAt,
      },
    }),
    prisma.findingStatusHistory.create({
      data: {
        findingId,
        changedById: actorUserId,
        fromStatus: existing.status,
        toStatus: "ACCEPTED_RISK",
        note: input.justification,
      },
    }),
  ]);

  await recordAuditEvent({
    workspaceId,
    actorUserId,
    action: "finding.risk_accepted",
    resourceType: "finding",
    resourceId: findingId,
    metadata: {
      severity: existing.severity,
      title: existing.title,
      expiresAt: expiresAt.toISOString(),
    },
    ipAddress,
  });

  return updated;
}

export async function listDeployments(
  workspaceId: string,
  filter: {
    projectId?: string;
    environment?: string;
    status?: DeploymentStatus;
  } = {},
) {
  return prisma.deployment.findMany({
    where: {
      workspaceId,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.environment ? { environment: filter.environment } : {}),
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      project: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function getDeploymentById(
  workspaceId: string,
  deploymentId: string,
) {
  const deployment = await prisma.deployment.findFirst({
    where: { id: deploymentId, workspaceId },
    include: {
      project: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
    },
  });
  if (!deployment) {
    throw new AppError("Deployment not found", 404, "NOT_FOUND");
  }
  return deployment;
}

export async function listReports(workspaceId: string) {
  return prisma.report.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      project: { select: { id: true, name: true } },
      requestedBy: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function getReportById(workspaceId: string, reportId: string) {
  const report = await prisma.report.findFirst({
    where: { id: reportId, workspaceId },
    include: {
      project: { select: { id: true, name: true } },
      requestedBy: { select: { id: true, name: true, email: true } },
    },
  });
  if (!report) {
    throw new AppError("Report not found", 404, "NOT_FOUND");
  }
  return report;
}
