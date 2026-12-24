import { Router } from "express";
import {
  connectRepositoryController,
  disconnectRepositoryController,
  getRepositoryController,
  listRepositoriesController,
} from "../controllers/repository.controller";
import { requireAuth } from "../middleware/auth";
import { requireCsrf } from "../middleware/csrf";
import { validateRequest } from "../middleware/validate";
import {
  requireWorkspaceMember,
  requireWorkspaceRole,
} from "../middleware/workspaceAuth";
import {
  createRepositorySchema,
  uuidParamSchema,
} from "../validators/workspace.validators";

export const repositoryRouter = Router();

repositoryRouter.use(requireAuth);
repositoryRouter.use(requireWorkspaceMember("header"));

repositoryRouter.get("/", listRepositoriesController);

repositoryRouter.post(
  "/",
  requireCsrf,
  requireWorkspaceRole("ADMIN", "DEVELOPER"),
  validateRequest({ body: createRepositorySchema }),
  connectRepositoryController,
);

repositoryRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getRepositoryController,
);

repositoryRouter.delete(
  "/:id",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema }),
  disconnectRepositoryController,
);
