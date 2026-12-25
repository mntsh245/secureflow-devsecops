import { Router } from "express";
import {
  deleteGitHubInstallationController,
  githubCallbackController,
  githubStatusController,
  githubWebhookController,
  installGitHubAppController,
  listGitHubInstallationReposController,
} from "../controllers/github.controller";
import { requireAuth } from "../middleware/auth";
import { requireCsrf } from "../middleware/csrf";
import { validateRequest } from "../middleware/validate";
import {
  requireWorkspaceMember,
  requireWorkspaceRole,
} from "../middleware/workspaceAuth";
import { uuidParamSchema } from "../validators/workspace.validators";

export const githubIntegrationRouter = Router();

// Public webhook verified strictly via HMAC-SHA256 signature (no session/CSRF).
githubIntegrationRouter.post("/webhook", githubWebhookController);

// GitHub App OAuth/installation callback verified via HMAC-signed state token.
githubIntegrationRouter.get("/callback", githubCallbackController);

// Authenticated, workspace-scoped endpoints
githubIntegrationRouter.get(
  "/status",
  requireAuth,
  requireWorkspaceMember("header"),
  githubStatusController,
);

githubIntegrationRouter.post(
  "/install",
  requireAuth,
  requireCsrf,
  requireWorkspaceMember("header"),
  requireWorkspaceRole("ADMIN"),
  installGitHubAppController,
);

githubIntegrationRouter.get(
  "/repositories",
  requireAuth,
  requireWorkspaceMember("header"),
  requireWorkspaceRole("ADMIN", "DEVELOPER"),
  listGitHubInstallationReposController,
);

githubIntegrationRouter.delete(
  "/:id",
  requireAuth,
  requireCsrf,
  requireWorkspaceMember("header"),
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema }),
  deleteGitHubInstallationController,
);
