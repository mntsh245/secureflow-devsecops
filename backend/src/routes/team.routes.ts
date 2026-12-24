import { Router } from "express";
import {
  acceptInvitationController,
  inviteMemberController,
  listTeamController,
  removeMemberController,
  revokeInvitationController,
  updateMemberRoleController,
} from "../controllers/team.controller";
import { requireAuth } from "../middleware/auth";
import { requireCsrf } from "../middleware/csrf";
import { validateRequest } from "../middleware/validate";
import {
  requireWorkspaceMember,
  requireWorkspaceRole,
} from "../middleware/workspaceAuth";
import {
  acceptInvitationSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  uuidParamSchema,
} from "../validators/workspace.validators";

export const teamRouter = Router();

teamRouter.use(requireAuth);

// Accepting an invitation does not require existing workspace membership.
teamRouter.post(
  "/invitations/accept",
  requireCsrf,
  validateRequest({ body: acceptInvitationSchema }),
  acceptInvitationController,
);

// All other team routes are scoped to an authorized workspace.
teamRouter.use(requireWorkspaceMember("header"));

teamRouter.get("/", listTeamController);

teamRouter.post(
  "/invitations",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ body: inviteMemberSchema }),
  inviteMemberController,
);

teamRouter.delete(
  "/invitations/:id",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema }),
  revokeInvitationController,
);

teamRouter.patch(
  "/members/:id",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema, body: updateMemberRoleSchema }),
  updateMemberRoleController,
);

teamRouter.delete(
  "/members/:id",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema }),
  removeMemberController,
);
