import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { openApiSpec } from "../config/openapi";
import { authRouter } from "./auth.routes";
import { githubIntegrationRouter } from "./github.routes";
import { healthRouter } from "./health.routes";
import { internalRouter } from "./internal.routes";
import {
  auditLogsRouter,
  deploymentsRouter,
  findingsRouter,
  integrationsRouter,
  notificationsRouter,
  pipelinesRouter,
  reportsRouter,
  scansRouter,
} from "./platform.routes";
import { projectRouter } from "./project.routes";
import { repositoryRouter } from "./repository.routes";
import { teamRouter } from "./team.routes";
import { userRouter } from "./user.routes";
import { workspaceRouter } from "./workspace.routes";

export const apiRouter = Router();

apiRouter.get("/openapi.json", (_req, res) => {
  res.status(200).json(openApiSpec);
});
apiRouter.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/workspaces", workspaceRouter);
apiRouter.use("/projects", projectRouter);
apiRouter.use("/repositories", repositoryRouter);
apiRouter.use("/team", teamRouter);
apiRouter.use("/integrations/github", githubIntegrationRouter);
apiRouter.use("/integrations", integrationsRouter);
apiRouter.use("/internal", internalRouter);
apiRouter.use("/pipelines", pipelinesRouter);
apiRouter.use("/scans", scansRouter);
apiRouter.use("/findings", findingsRouter);
apiRouter.use("/deployments", deploymentsRouter);
apiRouter.use("/reports", reportsRouter);
apiRouter.use("/audit-logs", auditLogsRouter);
apiRouter.use("/notifications", notificationsRouter);
