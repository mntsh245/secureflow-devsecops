import type { ProjectStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";

const REPO_SELECT = {
  id: true,
  owner: true,
  name: true,
  fullName: true,
  visibility: true,
  defaultBranch: true,
  htmlUrl: true,
  latestCommitSha: true,
  latestCommitAt: true,
} as const;

export interface ListProjectsFilter {
  search?: string;
  status?: ProjectStatus;
  environment?: string;
}

export async function listProjects(
  workspaceId: string,
  filter: ListProjectsFilter = {},
) {
  return prisma.project.findMany({
    where: {
      workspaceId,
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.environment ? { environment: filter.environment } : {}),
      ...(filter.search
        ? {
            OR: [
              { name: { contains: filter.search, mode: "insensitive" } },
              {
                description: {
                  contains: filter.search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: { repository: { select: REPO_SELECT } },
  });
}

async function assertRepositoryInWorkspace(
  workspaceId: string,
  repositoryId: string,
): Promise<void> {
  const repo = await prisma.repository.findFirst({
    where: { id: repositoryId, workspaceId },
    select: { id: true },
  });
  if (!repo) {
    throw new AppError(
      "Referenced repository does not belong to this workspace",
      400,
      "INVALID_REPOSITORY",
    );
  }
}

export async function createProject(
  workspaceId: string,
  input: {
    name: string;
    description?: string | null;
    environment: string;
    defaultBranch: string;
    repositoryId?: string | null;
  },
) {
  const existing = await prisma.project.findUnique({
    where: {
      workspaceId_name: {
        workspaceId,
        name: input.name,
      },
    },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(
      "A project with this name already exists in the workspace",
      409,
      "PROJECT_NAME_EXISTS",
    );
  }

  if (input.repositoryId) {
    await assertRepositoryInWorkspace(workspaceId, input.repositoryId);
  }

  return prisma.project.create({
    data: {
      workspaceId,
      name: input.name,
      description: input.description ?? null,
      environment: input.environment,
      defaultBranch: input.defaultBranch,
      repositoryId: input.repositoryId ?? null,
    },
    include: { repository: { select: REPO_SELECT } },
  });
}

export async function getProjectById(workspaceId: string, projectId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    include: { repository: { select: REPO_SELECT } },
  });
  if (!project) {
    throw new AppError("Project not found", 404, "NOT_FOUND");
  }
  return project;
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  input: {
    name?: string;
    description?: string | null;
    environment?: string;
    defaultBranch?: string;
    repositoryId?: string | null;
    status?: ProjectStatus;
  },
) {
  const current = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true, name: true },
  });
  if (!current) {
    throw new AppError("Project not found", 404, "NOT_FOUND");
  }

  if (input.name && input.name !== current.name) {
    const conflict = await prisma.project.findUnique({
      where: { workspaceId_name: { workspaceId, name: input.name } },
      select: { id: true },
    });
    if (conflict) {
      throw new AppError(
        "A project with this name already exists in the workspace",
        409,
        "PROJECT_NAME_EXISTS",
      );
    }
  }

  if (input.repositoryId) {
    await assertRepositoryInWorkspace(workspaceId, input.repositoryId);
  }

  return prisma.project.update({
    where: { id: projectId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.environment !== undefined
        ? { environment: input.environment }
        : {}),
      ...(input.defaultBranch !== undefined
        ? { defaultBranch: input.defaultBranch }
        : {}),
      ...(input.repositoryId !== undefined
        ? { repositoryId: input.repositoryId }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: { repository: { select: REPO_SELECT } },
  });
}

export async function deleteProject(
  workspaceId: string,
  projectId: string,
): Promise<void> {
  const deleted = await prisma.project.deleteMany({
    where: { id: projectId, workspaceId },
  });
  if (deleted.count === 0) {
    throw new AppError("Project not found", 404, "NOT_FOUND");
  }
}
