import { Router } from "express";
import { dispatchPipelineLiveController } from "../controllers/github.controller";
import {
  acceptFindingRiskController,
  approveDeploymentController,
  dispatchDeploymentController,
  dispatchScanController,
  downloadReportController,
  generateReportController,
  getDeploymentController,
  getFindingController,
  getPipelineController,
  getPipelineLogsController,
  getReportController,
  getScanController,
  listAuditLogsController,
  listDeploymentsController,
  listFindingsController,
  listIntegrationsController,
  listNotificationsController,
  listPipelinesController,
  listReportsController,
  listScanFindingsController,
  listScansController,
  markNotificationReadController,
  rollbackDeploymentController,
  updateFindingStatusController,
} from "../controllers/platform.controller";
import { requireAuth } from "../middleware/auth";
import { requireCsrf } from "../middleware/csrf";
import { validateRequest } from "../middleware/validate";
import {
  requireWorkspaceMember,
  requireWorkspaceRole,
} from "../middleware/workspaceAuth";
import {
  acceptRiskSchema,
  auditLogsQuerySchema,
  dispatchDeploymentSchema,
  dispatchPipelineSchema,
  dispatchScanSchema,
  generateReportSchema,
  listDeploymentsQuerySchema,
  listFindingsQuerySchema,
  listPipelinesQuerySchema,
  listScansQuerySchema,
  notificationsQuerySchema,
  updateFindingStatusSchema,
} from "../validators/platform.validators";
import { uuidParamSchema } from "../validators/workspace.validators";

const scopedAuth = [requireAuth, requireWorkspaceMember("header")] as const;

export const integrationsRouter = Router();
integrationsRouter.use(...scopedAuth);
integrationsRouter.get("/", listIntegrationsController);

export const pipelinesRouter = Router();
pipelinesRouter.use(...scopedAuth);
pipelinesRouter.get(
  "/",
  validateRequest({ query: listPipelinesQuerySchema }),
  listPipelinesController,
);
pipelinesRouter.post(
  "/dispatch",
  requireCsrf,
  requireWorkspaceRole("ADMIN", "DEVELOPER"),
  validateRequest({ body: dispatchPipelineSchema }),
  dispatchPipelineLiveController,
);
pipelinesRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getPipelineController,
);
pipelinesRouter.get(
  "/:id/logs",
  validateRequest({ params: uuidParamSchema }),
  getPipelineLogsController,
);

export const scansRouter = Router();
scansRouter.use(...scopedAuth);
scansRouter.get(
  "/",
  validateRequest({ query: listScansQuerySchema }),
  listScansController,
);
scansRouter.post(
  "/dispatch",
  requireCsrf,
  requireWorkspaceRole("ADMIN", "DEVELOPER"),
  validateRequest({ body: dispatchScanSchema }),
  dispatchScanController,
);
scansRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getScanController,
);
scansRouter.get(
  "/:id/findings",
  validateRequest({ params: uuidParamSchema }),
  listScanFindingsController,
);

export const findingsRouter = Router();
findingsRouter.use(...scopedAuth);
findingsRouter.get(
  "/",
  validateRequest({ query: listFindingsQuerySchema }),
  listFindingsController,
);
findingsRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getFindingController,
);
findingsRouter.patch(
  "/:id/status",
  requireCsrf,
  requireWorkspaceRole("ADMIN", "DEVELOPER"),
  validateRequest({ params: uuidParamSchema, body: updateFindingStatusSchema }),
  updateFindingStatusController,
);
findingsRouter.post(
  "/:id/accept-risk",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema, body: acceptRiskSchema }),
  acceptFindingRiskController,
);

export const deploymentsRouter = Router();
deploymentsRouter.use(...scopedAuth);
deploymentsRouter.get(
  "/",
  validateRequest({ query: listDeploymentsQuerySchema }),
  listDeploymentsController,
);
deploymentsRouter.post(
  "/dispatch",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ body: dispatchDeploymentSchema }),
  dispatchDeploymentController,
);
deploymentsRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getDeploymentController,
);
deploymentsRouter.post(
  "/:id/approve",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema }),
  approveDeploymentController,
);
deploymentsRouter.post(
  "/:id/rollback",
  requireCsrf,
  requireWorkspaceRole("ADMIN"),
  validateRequest({ params: uuidParamSchema }),
  rollbackDeploymentController,
);

export const reportsRouter = Router();
reportsRouter.use(...scopedAuth);
reportsRouter.get("/", listReportsController);
reportsRouter.post(
  "/generate",
  requireCsrf,
  requireWorkspaceRole("ADMIN", "DEVELOPER"),
  validateRequest({ body: generateReportSchema }),
  generateReportController,
);
reportsRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getReportController,
);
reportsRouter.get(
  "/:id/download",
  validateRequest({ params: uuidParamSchema }),
  downloadReportController,
);

export const auditLogsRouter = Router();
auditLogsRouter.use(...scopedAuth);
auditLogsRouter.get(
  "/",
  requireWorkspaceRole("ADMIN"),
  validateRequest({ query: auditLogsQuerySchema }),
  listAuditLogsController,
);

export const notificationsRouter = Router();
notificationsRouter.use(...scopedAuth);
notificationsRouter.get(
  "/",
  validateRequest({ query: notificationsQuerySchema }),
  listNotificationsController,
);
notificationsRouter.patch(
  "/:id/read",
  requireCsrf,
  validateRequest({ params: uuidParamSchema }),
  markNotificationReadController,
);
