import { Router } from "express";
import {
  createProjectController,
  deleteProjectController,
  getProjectController,
  listProjectsController,
  updateProjectController,
} from "../controllers/project.controller";
import { requireAuth } from "../middleware/auth";
import { requireCsrf } from "../middleware/csrf";
import { validateRequest } from "../middleware/validate";
import {
  requireWorkspaceMember,
  requireWorkspaceRole,
} from "../middleware/workspaceAuth";
import {
  createProjectSchema,
  listProjectsQuerySchema,
  updateProjectSchema,
  uuidParamSchema,
} from "../validators/workspace.validators";

export const projectRouter = Router();

projectRouter.use(requireAuth);
projectRouter.use(requireWorkspaceMember("header"));

projectRouter.get(
  "/",
  validateRequest({ query: listProjectsQuerySchema }),
  listProjectsController,
);

projectRouter.post(
  "/",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ body: createProjectSchema }),
  createProjectController,
);

projectRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getProjectController,
);

projectRouter.patch(
  "/:id",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema, body: updateProjectSchema }),
  updateProjectController,
);

projectRouter.delete(
  "/:id",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema }),
  deleteProjectController,
);
