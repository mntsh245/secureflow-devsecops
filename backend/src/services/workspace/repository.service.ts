import type { RepositoryVisibility } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";

export async function listRepositories(workspaceId: string) {
  return prisma.repository.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { projects: true } },
    },
  });
}

export async function connectRepository(
  workspaceId: string,
  connectedById: string,
  input: {
    owner: string;
    name: string;
    visibility: RepositoryVisibility;
    defaultBranch: string;
    htmlUrl?: string | null;
  },
) {
  const fullName = `${input.owner}/${input.name}`.toLowerCase();

  const existing = await prisma.repository.findUnique({
    where: {
      workspaceId_fullName: {
        workspaceId,
        fullName,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      "This repository is already connected to the workspace",
      409,
      "REPOSITORY_EXISTS",
    );
  }

  return prisma.repository.create({
    data: {
      workspaceId,
      owner: input.owner,
      name: input.name,
      fullName,
      visibility: input.visibility,
      defaultBranch: input.defaultBranch,
      htmlUrl: input.htmlUrl ?? `https://github.com/${input.owner}/${input.name}`,
      connectedById,
    },
    include: {
      _count: { select: { projects: true } },
    },
  });
}

export async function getRepositoryById(
  workspaceId: string,
  repositoryId: string,
) {
  const repo = await prisma.repository.findFirst({
    where: { id: repositoryId, workspaceId },
    include: {
      projects: {
        select: { id: true, name: true, status: true, environment: true },
      },
    },
  });
  if (!repo) {
    throw new AppError("Repository not found", 404, "NOT_FOUND");
  }
  return repo;
}

export async function disconnectRepository(
  workspaceId: string,
  repositoryId: string,
): Promise<void> {
  const deleted = await prisma.repository.deleteMany({
    where: { id: repositoryId, workspaceId },
  });
  if (deleted.count === 0) {
    throw new AppError("Repository not found", 404, "NOT_FOUND");
  }
}
