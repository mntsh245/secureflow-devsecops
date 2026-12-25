import type { Request, Response } from "express";
import {
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  updateProject,
} from "../services/workspace/project.service";
import { recordAuditEvent } from "../services/audit.service";
import { asyncHandler } from "../utils/asyncHandler";

export const listProjectsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { search, status, environment } = req.query as {
      search?: string;
      status?: "ACTIVE" | "ARCHIVED";
      environment?: string;
    };
    const projects = await listProjects(req.workspace!.id, {
      search,
      status,
      environment,
    });
    res.status(200).json({ projects });
  },
);

export const createProjectController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const project = await createProject(req.workspace!.id, req.body);
    await recordAuditEvent({
      workspaceId: req.workspace!.id,
      actorUserId: req.user!.id,
      action: "project.created",
      resourceType: "project",
      resourceId: project.id,
      metadata: { name: project.name, environment: project.environment },
      ipAddress: req.ip,
    });
    res.status(201).json({ project });
  },
);

export const getProjectController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const project = await getProjectById(req.workspace!.id, req.params.id);
    res.status(200).json({ project });
  },
);

export const updateProjectController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const project = await updateProject(
      req.workspace!.id,
      req.params.id,
      req.body,
    );
    res.status(200).json({ project, message: "Project updated" });
  },
);

export const deleteProjectController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await deleteProject(req.workspace!.id, req.params.id);
    await recordAuditEvent({
      workspaceId: req.workspace!.id,
      actorUserId: req.user!.id,
      action: "project.deleted",
      resourceType: "project",
      resourceId: req.params.id,
      ipAddress: req.ip,
    });
    res.status(200).json({ message: "Project deleted" });
  },
);
