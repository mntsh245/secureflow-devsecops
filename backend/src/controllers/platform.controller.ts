import type { Request, Response } from "express";
import {
  approveDeployment,
  dispatchDeployment,
  rollbackDeployment,
} from "../services/deployment.service";
import { listAuditLogs } from "../services/audit.service";
import {
  listNotifications,
  markNotificationRead,
} from "../services/notifications/notification.service";
import {
  acceptFindingRisk,
  getDeploymentById,
  getFindingById,
  getPipelineById,
  getReportById,
  getScanById,
  listDeployments,
  listFindings,
  listIntegrations,
  listPipelines,
  listReports,
  listScanFindings,
  listScans,
  updateFindingStatus,
} from "../services/platform.service";
import {
  buildReportDownload,
  createReportRecord,
} from "../services/reports/report.service";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";

function notImplemented(message: string) {
  throw new AppError(message, 501, "NOT_IMPLEMENTED");
}

// Integrations
export const listIntegrationsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const integrations = await listIntegrations(req.workspace!.id);
    res.status(200).json({ integrations });
  },
);

// Pipelines
export const listPipelinesController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const pipelines = await listPipelines(req.workspace!.id, req.query);
    res.status(200).json({ pipelines });
  },
);

export const getPipelineController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const pipeline = await getPipelineById(req.workspace!.id, req.params.id);
    res.status(200).json({ pipeline });
  },
);

export const getPipelineLogsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const pipeline = await getPipelineById(req.workspace!.id, req.params.id);
    res.status(200).json({
      pipelineId: pipeline.id,
      logsUrl: pipeline.logsUrl,
      stages: pipeline.stages.map((s) => ({
        id: s.id,
        name: s.name,
        status: s.status,
        logSummary: s.logSummary,
      })),
    });
  },
);

export const dispatchPipelineController = asyncHandler(
  async (_req: Request, _res: Response): Promise<void> => {
    notImplemented(
      "GitHub Actions workflow dispatch is implemented in Phase 6 (GitHub Integration).",
    );
  },
);

// Scans
export const listScansController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const scans = await listScans(req.workspace!.id, req.query);
    res.status(200).json({ scans });
  },
);

export const getScanController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const scan = await getScanById(req.workspace!.id, req.params.id);
    res.status(200).json({ scan });
  },
);

export const listScanFindingsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const findings = await listScanFindings(req.workspace!.id, req.params.id);
    res.status(200).json({ findings });
  },
);

export const dispatchScanController = asyncHandler(
  async (_req: Request, _res: Response): Promise<void> => {
    notImplemented(
      "Automated security scanner dispatch (Semgrep, Trivy, Gitleaks, ZAP) is implemented in Phase 7.",
    );
  },
);

// Vulnerabilities / Findings
export const listFindingsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const findings = await listFindings(req.workspace!.id, req.query);
    res.status(200).json({ findings });
  },
);

export const getFindingController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const finding = await getFindingById(req.workspace!.id, req.params.id);
    res.status(200).json({ finding });
  },
);

export const updateFindingStatusController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const finding = await updateFindingStatus(
      req.workspace!.id,
      req.params.id,
      req.user!.id,
      req.body,
      req.ip,
    );
    res.status(200).json({ finding, message: "Finding status updated" });
  },
);

export const acceptFindingRiskController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const finding = await acceptFindingRisk(
      req.workspace!.id,
      req.params.id,
      req.user!.id,
      req.body,
      req.ip,
    );
    res.status(200).json({ finding, message: "Risk acceptance recorded" });
  },
);

// Deployments
export const listDeploymentsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const deployments = await listDeployments(req.workspace!.id, req.query);
    res.status(200).json({ deployments });
  },
);

export const getDeploymentController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const deployment = await getDeploymentById(
      req.workspace!.id,
      req.params.id,
    );
    res.status(200).json({ deployment });
  },
);

export const dispatchDeploymentController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const deployment = await dispatchDeployment(
      req.workspace!.id,
      req.user!.id,
      req.body,
      req.ip,
    );
    res.status(201).json({
      deployment,
      message:
        deployment.status === "PENDING_APPROVAL"
          ? "Production deployment queued for ADMIN approval."
          : "Deployment approved for execution via AWS EC2/SSM workflow.",
    });
  },
);

export const approveDeploymentController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const deployment = await approveDeployment(
      req.workspace!.id,
      req.params.id,
      req.user!.id,
      req.ip,
    );
    res.status(200).json({ deployment, message: "Deployment approved" });
  },
);

export const rollbackDeploymentController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const deployment = await rollbackDeployment(
      req.workspace!.id,
      req.params.id,
      req.user!.id,
      req.ip,
    );
    res.status(201).json({
      deployment,
      message: "Rollback created using previous approved digest",
    });
  },
);

// Reports
export const listReportsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const reports = await listReports(req.workspace!.id);
    res.status(200).json({ reports });
  },
);

export const getReportController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const report = await getReportById(req.workspace!.id, req.params.id);
    res.status(200).json({ report });
  },
);

export const generateReportController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const report = await createReportRecord(
      req.workspace!.id,
      req.user!.id,
      req.body,
      req.ip,
    );
    res.status(201).json({ report, message: "Report generated" });
  },
);

export const downloadReportController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const file = await buildReportDownload(req.workspace!.id, req.params.id);
    res.setHeader("Content-Type", file.contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.filename}"`,
    );
    res.status(200).send(file.body);
  },
);

// Audit Logs (append-only, ADMIN only)
export const listAuditLogsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { action, resourceType, limit } = req.query as {
      action?: string;
      resourceType?: string;
      limit?: number;
    };
    const auditLogs = await listAuditLogs(req.workspace!.id, {
      action,
      resourceType,
      limit,
    });
    res.status(200).json({ auditLogs });
  },
);

// Notifications
export const listNotificationsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const unreadOnly = Boolean(req.query.unreadOnly);
    const result = await listNotifications(
      req.workspace!.id,
      req.user!.id,
      unreadOnly,
    );
    res.status(200).json(result);
  },
);

export const markNotificationReadController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const notification = await markNotificationRead(
      req.workspace!.id,
      req.user!.id,
      req.params.id,
    );
    res.status(200).json({ notification });
  },
);
