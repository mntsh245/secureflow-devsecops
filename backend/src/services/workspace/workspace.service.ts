import type { WorkspaceRole } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";

function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "workspace"}-${suffix}`;
}

export async function listUserWorkspaces(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      workspace: {
        include: {
          _count: {
            select: {
              members: true,
              projects: true,
              repositories: true,
            },
          },
          securityPolicy: true,
        },
      },
    },
  });

  return memberships.map((m) => ({
    id: m.workspace.id,
    name: m.workspace.name,
    slug: m.workspace.slug,
    role: m.role as WorkspaceRole,
    createdAt: m.workspace.createdAt,
    updatedAt: m.workspace.updatedAt,
    counts: m.workspace._count,
    securityPolicy: m.workspace.securityPolicy,
  }));
}

export async function createWorkspace(
  userId: string,
  input: { name: string; slug?: string },
) {
  const slug = input.slug?.trim() || generateSlug(input.name);

  const existing = await prisma.workspace.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(
      "A workspace with this slug already exists",
      409,
      "WORKSPACE_SLUG_EXISTS",
    );
  }

  const workspace = await prisma.$transaction(async (tx) => {
    const created = await tx.workspace.create({
      data: {
        name: input.name,
        slug,
        members: {
          create: {
            userId,
            role: "ADMIN",
          },
        },
        securityPolicy: {
          create: {},
        },
      },
      include: {
        _count: {
          select: {
            members: true,
            projects: true,
            repositories: true,
          },
        },
        securityPolicy: true,
      },
    });
    return created;
  });

  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    role: "ADMIN" as WorkspaceRole,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
    counts: workspace._count,
    securityPolicy: workspace.securityPolicy,
  };
}

export async function getWorkspaceById(
  workspaceId: string,
  role: WorkspaceRole,
) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      _count: {
        select: {
          members: true,
          projects: true,
          repositories: true,
        },
      },
      securityPolicy: true,
    },
  });

  if (!workspace) {
    throw new AppError("Workspace not found", 404, "NOT_FOUND");
  }

  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    role,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
    counts: workspace._count,
    securityPolicy: workspace.securityPolicy,
  };
}

export async function updateWorkspace(
  workspaceId: string,
  role: WorkspaceRole,
  input: {
    name?: string;
    slug?: string;
    securityPolicy?: {
      blockCritical?: boolean;
      blockHigh?: boolean;
      warnMedium?: boolean;
      reportLow?: boolean;
      blockSecrets?: boolean;
      blockFailedTests?: boolean;
    };
  },
) {
  if (input.slug) {
    const conflict = await prisma.workspace.findFirst({
      where: { slug: input.slug, id: { not: workspaceId } },
      select: { id: true },
    });
    if (conflict) {
      throw new AppError(
        "A workspace with this slug already exists",
        409,
        "WORKSPACE_SLUG_EXISTS",
      );
    }
  }

  const updated = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.securityPolicy
        ? {
            securityPolicy: {
              upsert: {
                create: input.securityPolicy,
                update: input.securityPolicy,
              },
            },
          }
        : {}),
    },
    include: {
      _count: {
        select: {
          members: true,
          projects: true,
          repositories: true,
        },
      },
      securityPolicy: true,
    },
  });

  return {
    id: updated.id,
    name: updated.name,
    slug: updated.slug,
    role,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
    counts: updated._count,
    securityPolicy: updated.securityPolicy,
  };
}

export async function deleteWorkspace(workspaceId: string): Promise<void> {
  await prisma.workspace.delete({
    where: { id: workspaceId },
  });
}

export async function getWorkspaceSummary(workspaceId: string) {
  const [
    totalProjects,
    activeProjects,
    archivedProjects,
    totalRepositories,
    totalMembers,
    pendingInvitations,
    totalPipelineRuns,
    succeededPipelines,
    openVulnerabilities,
    criticalVulnerabilities,
    highVulnerabilities,
    mediumVulnerabilities,
    lowVulnerabilities,
    infoVulnerabilities,
    successfulDeployments,
    recentProjects,
    latestScans,
    recentActivities,
  ] = await prisma.$transaction([
    prisma.project.count({ where: { workspaceId } }),
    prisma.project.count({ where: { workspaceId, status: "ACTIVE" } }),
    prisma.project.count({ where: { workspaceId, status: "ARCHIVED" } }),
    prisma.repository.count({ where: { workspaceId } }),
    prisma.workspaceMember.count({ where: { workspaceId } }),
    prisma.invitation.count({
      where: {
        workspaceId,
        acceptedAt: null,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    }),
    prisma.pipeline.count({ where: { workspaceId } }),
    prisma.pipeline.count({ where: { workspaceId, status: "SUCCEEDED" } }),
    prisma.finding.count({
      where: { workspaceId, status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
    prisma.finding.count({
      where: {
        workspaceId,
        severity: "CRITICAL",
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    }),
    prisma.finding.count({
      where: {
        workspaceId,
        severity: "HIGH",
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    }),
    prisma.finding.count({
      where: {
        workspaceId,
        severity: "MEDIUM",
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    }),
    prisma.finding.count({
      where: {
        workspaceId,
        severity: "LOW",
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    }),
    prisma.finding.count({
      where: {
        workspaceId,
        severity: "INFO",
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    }),
    prisma.deployment.count({
      where: { workspaceId, status: "SUCCEEDED" },
    }),
    prisma.project.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: {
        repository: {
          select: { id: true, fullName: true, visibility: true },
        },
      },
    }),
    prisma.scan.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        project: { select: { id: true, name: true } },
        _count: { select: { findings: true } },
      },
    }),
    prisma.auditLog.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        actor: { select: { id: true, name: true } },
      },
    }),
  ]);

  const pipelineSuccessRate =
    totalPipelineRuns > 0
      ? Math.round((succeededPipelines / totalPipelineRuns) * 100)
      : null;

  return {
    totalProjects,
    activeProjects,
    archivedProjects,
    totalRepositories,
    totalMembers,
    pendingInvitations,
    totalPipelineRuns,
    pipelineSuccessRate,
    openVulnerabilities,
    criticalVulnerabilities,
    successfulDeployments,
    severityDistribution: {
      CRITICAL: criticalVulnerabilities,
      HIGH: highVulnerabilities,
      MEDIUM: mediumVulnerabilities,
      LOW: lowVulnerabilities,
      INFO: infoVulnerabilities,
    },
    recentProjects,
    latestScans,
    recentActivities,
  };
}
