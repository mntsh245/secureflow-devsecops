import type { Request, Response } from "express";
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaceById,
  getWorkspaceSummary,
  listUserWorkspaces,
  updateWorkspace,
} from "../services/workspace/workspace.service";
import { recordAuditEvent } from "../services/audit.service";
import { asyncHandler } from "../utils/asyncHandler";

export const listWorkspacesController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const workspaces = await listUserWorkspaces(req.user!.id);
    res.status(200).json({ workspaces });
  },
);

export const createWorkspaceController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const workspace = await createWorkspace(req.user!.id, req.body);
    await recordAuditEvent({
      workspaceId: workspace.id,
      actorUserId: req.user!.id,
      action: "workspace.created",
      resourceType: "workspace",
      resourceId: workspace.id,
      metadata: { name: workspace.name, slug: workspace.slug },
      ipAddress: req.ip,
    });
    res.status(201).json({ workspace });
  },
);

export const getWorkspaceController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const workspace = await getWorkspaceById(
      req.workspace!.id,
      req.workspace!.role,
    );
    res.status(200).json({ workspace });
  },
);

export const updateWorkspaceController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const workspace = await updateWorkspace(
      req.workspace!.id,
      req.workspace!.role,
      req.body,
    );
    await recordAuditEvent({
      workspaceId: workspace.id,
      actorUserId: req.user!.id,
      action: req.body.securityPolicy
        ? "security_policy.updated"
        : "workspace.updated",
      resourceType: "workspace",
      resourceId: workspace.id,
      ipAddress: req.ip,
    });
    res.status(200).json({ workspace, message: "Workspace updated" });
  },
);

export const deleteWorkspaceController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await deleteWorkspace(req.workspace!.id);
    res.status(200).json({ message: "Workspace deleted" });
  },
);

export const workspaceSummaryController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const summary = await getWorkspaceSummary(req.workspace!.id);
    res.status(200).json({ summary });
  },
);
