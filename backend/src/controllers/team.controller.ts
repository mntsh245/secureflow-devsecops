import type { Request, Response } from "express";
import {
  acceptInvitation,
  inviteMember,
  listTeam,
  removeMember,
  revokeInvitation,
  updateMemberRole,
} from "../services/workspace/team.service";
import { recordAuditEvent } from "../services/audit.service";
import { asyncHandler } from "../utils/asyncHandler";

export const listTeamController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const team = await listTeam(req.workspace!.id);
    res.status(200).json(team);
  },
);

export const inviteMemberController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const invitation = await inviteMember(
      req.workspace!.id,
      req.workspace!.name,
      req.user!,
      req.body,
    );
    res.status(201).json({
      invitation,
      message: "Invitation sent",
    });
  },
);

export const acceptInvitationController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await acceptInvitation(req.body.token, req.user!);
    res.status(200).json({
      ...result,
      message: `Joined ${result.workspace.name}`,
    });
  },
);

export const revokeInvitationController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await revokeInvitation(req.workspace!.id, req.params.id);
    res.status(200).json({ message: "Invitation revoked" });
  },
);

export const updateMemberRoleController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const member = await updateMemberRole(
      req.workspace!.id,
      req.params.id,
      req.body.role,
    );
    await recordAuditEvent({
      workspaceId: req.workspace!.id,
      actorUserId: req.user!.id,
      action: "team.role_updated",
      resourceType: "workspace_member",
      resourceId: req.params.id,
      metadata: { role: req.body.role },
      ipAddress: req.ip,
    });
    res.status(200).json({ member, message: "Member role updated" });
  },
);

export const removeMemberController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await removeMember(req.workspace!.id, req.params.id);
    res.status(200).json({ message: "Member removed" });
  },
);
