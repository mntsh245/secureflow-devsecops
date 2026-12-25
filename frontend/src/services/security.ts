import { apiRequest } from "./api";

export type ScanType = "SAST" | "SCA" | "SECRETS" | "CONTAINER" | "DAST";
export type FindingSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";
export type FindingStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "ACCEPTED_RISK";
export type DeploymentStatus =
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "DEPLOYING"
  | "SUCCEEDED"
  | "FAILED"
  | "ROLLED_BACK";
export type ReportType =
  | "SECURITY_SUMMARY"
  | "VULNERABILITY"
  | "PIPELINE"
  | "DEPLOYMENT"
  | "PROJECT_SECURITY"
  | "MONTHLY_TREND";
export type ReportFormat = "PDF" | "CSV" | "JSON";

export interface ScanRecord {
  id: string;
  projectId: string;
  type: ScanType;
  scanner: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  target: string | null;
  durationMs: number | null;
  completedAt: string | null;
  createdAt: string;
  project: { id: string; name: string };
  _count: { findings: number };
}

export interface FindingRecord {
  id: string;
  projectId: string;
  scanId: string;
  title: string;
  description: string;
  severity: FindingSeverity;
  status: FindingStatus;
  scanner: string;
  category: string | null;
  cveId: string | null;
  filePath: string | null;
  lineNumber: number | null;
  packageName: string | null;
  remediation: string | null;
  referenceUrl: string | null;
  riskJustification: string | null;
  riskExpiresAt: string | null;
  detectedAt: string;
  project: { id: string; name: string };
}

export interface FindingDetail extends FindingRecord {
  scan: { id: string; type: ScanType; scanner: string; completedAt: string | null };
  riskAcceptedBy: { id: string; name: string; email: string } | null;
  statusHistory: Array<{
    id: string;
    fromStatus: FindingStatus | null;
    toStatus: FindingStatus;
    note: string | null;
    createdAt: string;
    changedBy: { id: string; name: string; email: string } | null;
  }>;
}

export interface DeploymentRecord {
  id: string;
  projectId: string;
  environment: string;
  imageTag: string;
  imageDigest: string;
  status: DeploymentStatus;
  targetHost: string | null;
  healthStatus: string | null;
  approvedAt: string | null;
  rollbackFromId: string | null;
  deployedAt: string | null;
  createdAt: string;
  project: { id: string; name: string };
  approvedBy: { id: string; name: string; email: string } | null;
}

export interface ReportRecord {
  id: string;
  projectId: string | null;
  type: ReportType;
  format: ReportFormat;
  status: "QUEUED" | "GENERATING" | "COMPLETED" | "FAILED";
  generatedAt: string | null;
  createdAt: string;
  project: { id: string; name: string } | null;
  requestedBy: { id: string; name: string; email: string };
}

function wsHeaders(workspaceId: string): Record<string, string> {
  return { "X-Workspace-Id": workspaceId };
}

export const securityApi = {
  listScans: (workspaceId: string, params?: { type?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.type) query.set("type", params.type);
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return apiRequest<{ scans: ScanRecord[] }>(
      `/scans${qs ? `?${qs}` : ""}`,
      { headers: wsHeaders(workspaceId) },
    );
  },

  listFindings: (
    workspaceId: string,
    params?: { severity?: string; status?: string; scanner?: string },
  ) => {
    const query = new URLSearchParams();
    if (params?.severity) query.set("severity", params.severity);
    if (params?.status) query.set("status", params.status);
    if (params?.scanner) query.set("scanner", params.scanner);
    const qs = query.toString();
    return apiRequest<{ findings: FindingRecord[] }>(
      `/findings${qs ? `?${qs}` : ""}`,
      { headers: wsHeaders(workspaceId) },
    );
  },

  getFinding: (workspaceId: string, findingId: string) =>
    apiRequest<{ finding: FindingDetail }>(`/findings/${findingId}`, {
      headers: wsHeaders(workspaceId),
    }),

  updateFindingStatus: (
    workspaceId: string,
    findingId: string,
    payload: { status: "OPEN" | "IN_PROGRESS" | "RESOLVED"; note?: string },
  ) =>
    apiRequest<{ finding: FindingRecord; message: string }>(
      `/findings/${findingId}/status`,
      { method: "PATCH", headers: wsHeaders(workspaceId), body: payload },
    ),

  acceptFindingRisk: (
    workspaceId: string,
    findingId: string,
    payload: { justification: string; expiresAt: string },
  ) =>
    apiRequest<{ finding: FindingRecord; message: string }>(
      `/findings/${findingId}/accept-risk`,
      { method: "POST", headers: wsHeaders(workspaceId), body: payload },
    ),

  listDeployments: (workspaceId: string) =>
    apiRequest<{ deployments: DeploymentRecord[] }>("/deployments", {
      headers: wsHeaders(workspaceId),
    }),

  dispatchDeployment: (
    workspaceId: string,
    payload: { projectId: string; environment: string; imageDigest: string },
  ) =>
    apiRequest<{ deployment: DeploymentRecord; message: string }>(
      "/deployments/dispatch",
      { method: "POST", headers: wsHeaders(workspaceId), body: payload },
    ),

  approveDeployment: (workspaceId: string, deploymentId: string) =>
    apiRequest<{ deployment: DeploymentRecord; message: string }>(
      `/deployments/${deploymentId}/approve`,
      { method: "POST", headers: wsHeaders(workspaceId) },
    ),

  rollbackDeployment: (workspaceId: string, deploymentId: string) =>
    apiRequest<{ deployment: DeploymentRecord; message: string }>(
      `/deployments/${deploymentId}/rollback`,
      { method: "POST", headers: wsHeaders(workspaceId) },
    ),

  listReports: (workspaceId: string) =>
    apiRequest<{ reports: ReportRecord[] }>("/reports", {
      headers: wsHeaders(workspaceId),
    }),

  generateReport: (
    workspaceId: string,
    payload: { projectId?: string; type: ReportType; format: ReportFormat },
  ) =>
    apiRequest<{ report: ReportRecord; message: string }>(
      "/reports/generate",
      { method: "POST", headers: wsHeaders(workspaceId), body: payload },
    ),

  downloadReport: async (workspaceId: string, reportId: string) => {
    const response = await fetch(`/api/v1/reports/${reportId}/download`, {
      credentials: "include",
      headers: { "X-Workspace-Id": workspaceId },
    });
    if (!response.ok) {
      throw new Error(`Download failed (HTTP ${response.status})`);
    }
    const blob = await response.blob();
    const disposition = response.headers.get("content-disposition") ?? "";
    const match = disposition.match(/filename="([^"]+)"/);
    const filename = match?.[1] ?? `secureflow-report-${reportId.slice(0, 8)}`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
