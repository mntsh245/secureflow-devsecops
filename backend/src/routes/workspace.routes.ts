import { Router } from "express";
import {
  createWorkspaceController,
  deleteWorkspaceController,
  getWorkspaceController,
  listWorkspacesController,
  updateWorkspaceController,
  workspaceSummaryController,
} from "../controllers/workspace.controller";
import { requireAuth } from "../middleware/auth";
import { requireCsrf } from "../middleware/csrf";
import { validateRequest } from "../middleware/validate";
import {
  requireWorkspaceMember,
  requireWorkspaceRole,
} from "../middleware/workspaceAuth";
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  uuidParamSchema,
} from "../validators/workspace.validators";

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.get("/", listWorkspacesController);

workspaceRouter.post(
  "/",
  requireCsrf,
  validateRequest({ body: createWorkspaceSchema }),
  createWorkspaceController,
);

workspaceRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  requireWorkspaceMember("param"),
  getWorkspaceController,
);

workspaceRouter.get(
  "/:id/summary",
  validateRequest({ params: uuidParamSchema }),
  requireWorkspaceMember("param"),
  workspaceSummaryController,
);

workspaceRouter.patch(
  "/:id",
  requireCsrf,
  validateRequest({ params: uuidParamSchema, body: updateWorkspaceSchema }),
  requireWorkspaceMember("param"),
  requireWorkspaceRole("ADMIN"),
  updateWorkspaceController,
);

workspaceRouter.delete(
  "/:id",
  requireCsrf,
  validateRequest({ params: uuidParamSchema }),
  requireWorkspaceMember("param"),
  requireWorkspaceRole("ADMIN"),
  deleteWorkspaceController,
);
