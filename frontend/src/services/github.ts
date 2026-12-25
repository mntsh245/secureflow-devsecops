import { apiRequest } from "./api";

export interface IntegrationItem {
  id: string | null;
  provider:
    | "GITHUB"
    | "AWS"
    | "SEMGREP"
    | "TRIVY"
    | "GITLEAKS"
    | "OWASP_ZAP";
  status: "NOT_CONFIGURED" | "CONNECTED" | "DISCONNECTED" | "ERROR";
  config: Record<string, unknown>;
  lastSyncedAt: string | null;
  updatedAt: string | null;
}

export interface GitHubInstallation {
  id: string;
  installationId: string;
  accountLogin: string;
  accountType: string;
  createdAt: string;
}

export interface GitHubStatusResponse {
  configured: boolean;
  webhookConfigured: boolean;
  appSlug: string | null;
  installations: GitHubInstallation[];
}

export interface PipelineRecord {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  branch: string;
  commitSha: string | null;
  triggerType: string;
  status:
    | "QUEUED"
    | "RUNNING"
    | "SUCCEEDED"
    | "FAILED"
    | "BLOCKED"
    | "CANCELLED";
  workflowRunId: string | null;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  logsUrl: string | null;
  createdAt: string;
  project: { id: string; name: string; environment: string };
}

export interface PipelineStageRecord {
  id: string;
  name: string;
  status: PipelineRecord["status"];
  orderIndex: number;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  logSummary: string | null;
}

export interface PipelineDetail extends PipelineRecord {
  stages: PipelineStageRecord[];
  scans: Array<{
    id: string;
    type: string;
    scanner: string;
    status: string;
  }>;
}

function wsHeaders(workspaceId: string): Record<string, string> {
  return { "X-Workspace-Id": workspaceId };
}

export const githubApi = {
  listIntegrations: (workspaceId: string) =>
    apiRequest<{ integrations: IntegrationItem[] }>("/integrations", {
      headers: wsHeaders(workspaceId),
    }),

  getGitHubStatus: (workspaceId: string) =>
    apiRequest<GitHubStatusResponse>("/integrations/github/status", {
      headers: wsHeaders(workspaceId),
    }),

  initiateGitHubInstall: (workspaceId: string) =>
    apiRequest<{ installUrl: string }>("/integrations/github/install", {
      method: "POST",
      headers: wsHeaders(workspaceId),
    }),

  disconnectGitHubInstallation: (workspaceId: string, installationId: string) =>
    apiRequest<{ message: string }>(`/integrations/github/${installationId}`, {
      method: "DELETE",
      headers: wsHeaders(workspaceId),
    }),

  listPipelines: (workspaceId: string, params?: { projectId?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.projectId) query.set("projectId", params.projectId);
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return apiRequest<{ pipelines: PipelineRecord[] }>(
      `/pipelines${qs ? `?${qs}` : ""}`,
      { headers: wsHeaders(workspaceId) },
    );
  },

  getPipeline: (workspaceId: string, pipelineId: string) =>
    apiRequest<{ pipeline: PipelineDetail }>(`/pipelines/${pipelineId}`, {
      headers: wsHeaders(workspaceId),
    }),

  dispatchPipeline: (
    workspaceId: string,
    payload: { projectId: string; branch: string },
  ) =>
    apiRequest<{ pipeline: PipelineRecord; message: string }>(
      "/pipelines/dispatch",
      {
        method: "POST",
        headers: wsHeaders(workspaceId),
        body: payload,
      },
    ),
};
