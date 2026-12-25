import { apiRequest } from "./api";

export type WorkspaceRole = "ADMIN" | "DEVELOPER" | "VIEWER";
export type ProjectStatus = "ACTIVE" | "ARCHIVED";
export type RepositoryVisibility = "PUBLIC" | "PRIVATE" | "INTERNAL";

export interface SecurityPolicy {
  id: string;
  workspaceId: string;
  blockCritical: boolean;
  blockHigh: boolean;
  warnMedium: boolean;
  reportLow: boolean;
  blockSecrets: boolean;
  blockFailedTests: boolean;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  role: WorkspaceRole;
  createdAt: string;
  updatedAt: string;
  counts: {
    members: number;
    projects: number;
    repositories: number;
  };
  securityPolicy: SecurityPolicy | null;
}

export interface Repository {
  id: string;
  workspaceId: string;
  owner: string;
  name: string;
  fullName: string;
  visibility: RepositoryVisibility;
  defaultBranch: string;
  htmlUrl: string | null;
  latestCommitSha: string | null;
  latestCommitAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { projects: number };
  projects?: Array<{
    id: string;
    name: string;
    status: ProjectStatus;
    environment: string;
  }>;
}

export interface Project {
  id: string;
  workspaceId: string;
  repositoryId: string | null;
  name: string;
  description: string | null;
  environment: string;
  defaultBranch: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  repository: Pick<
    Repository,
    "id" | "owner" | "name" | "fullName" | "visibility" | "defaultBranch" | "htmlUrl" | "latestCommitSha" | "latestCommitAt"
  > | null;
}

export interface WorkspaceSummary {
  totalProjects: number;
  activeProjects: number;
  archivedProjects: number;
  totalRepositories: number;
  totalMembers: number;
  pendingInvitations: number;
  totalPipelineRuns: number;
  pipelineSuccessRate: number | null;
  openVulnerabilities: number;
  criticalVulnerabilities: number;
  successfulDeployments: number;
  severityDistribution: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
    INFO: number;
  };
  recentProjects: Array<{
    id: string;
    name: string;
    environment: string;
    status: ProjectStatus;
    updatedAt: string;
    repository: {
      id: string;
      fullName: string;
      visibility: RepositoryVisibility;
    } | null;
  }>;
  latestScans: Array<{
    id: string;
    type: string;
    scanner: string;
    status: string;
    createdAt: string;
    project: { id: string; name: string };
    _count: { findings: number };
  }>;
  recentActivities: Array<{
    id: string;
    action: string;
    resourceType: string;
    createdAt: string;
    actor: { id: string; name: string } | null;
  }>;
}

export interface TeamMember {
  id: string;
  userId: string;
  role: WorkspaceRole;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    emailVerifiedAt: string | null;
  };
}

export interface TeamInvitation {
  id: string;
  email: string;
  role: WorkspaceRole;
  expiresAt: string;
  createdAt: string;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
}

function wsHeaders(workspaceId: string): Record<string, string> {
  return { "X-Workspace-Id": workspaceId };
}

export const workspaceApi = {
  listWorkspaces: () =>
    apiRequest<{ workspaces: Workspace[] }>("/workspaces"),

  createWorkspace: (payload: { name: string; slug?: string }) =>
    apiRequest<{ workspace: Workspace }>("/workspaces", {
      method: "POST",
      body: payload,
    }),

  updateWorkspace: (
    workspaceId: string,
    payload: {
      name?: string;
      slug?: string;
      securityPolicy?: Partial<
        Pick<
          SecurityPolicy,
          | "blockCritical"
          | "blockHigh"
          | "warnMedium"
          | "reportLow"
          | "blockSecrets"
          | "blockFailedTests"
        >
      >;
    },
  ) =>
    apiRequest<{ workspace: Workspace; message: string }>(
      `/workspaces/${workspaceId}`,
      { method: "PATCH", body: payload },
    ),

  deleteWorkspace: (workspaceId: string) =>
    apiRequest<{ message: string }>(`/workspaces/${workspaceId}`, {
      method: "DELETE",
    }),

  getSummary: (workspaceId: string) =>
    apiRequest<{ summary: WorkspaceSummary }>(
      `/workspaces/${workspaceId}/summary`,
    ),

  listProjects: (
    workspaceId: string,
    params?: { search?: string; status?: string; environment?: string },
  ) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.status) query.set("status", params.status);
    if (params?.environment) query.set("environment", params.environment);
    const qs = query.toString();
    return apiRequest<{ projects: Project[] }>(
      `/projects${qs ? `?${qs}` : ""}`,
      { headers: wsHeaders(workspaceId) },
    );
  },

  getProject: (workspaceId: string, projectId: string) =>
    apiRequest<{ project: Project }>(`/projects/${projectId}`, {
      headers: wsHeaders(workspaceId),
    }),

  createProject: (
    workspaceId: string,
    payload: {
      name: string;
      description?: string | null;
      environment: string;
      defaultBranch: string;
      repositoryId?: string | null;
    },
  ) =>
    apiRequest<{ project: Project }>("/projects", {
      method: "POST",
      headers: wsHeaders(workspaceId),
      body: payload,
    }),

  updateProject: (
    workspaceId: string,
    projectId: string,
    payload: {
      name?: string;
      description?: string | null;
      environment?: string;
      defaultBranch?: string;
      repositoryId?: string | null;
      status?: ProjectStatus;
    },
  ) =>
    apiRequest<{ project: Project; message: string }>(`/projects/${projectId}`, {
      method: "PATCH",
      headers: wsHeaders(workspaceId),
      body: payload,
    }),

  deleteProject: (workspaceId: string, projectId: string) =>
    apiRequest<{ message: string }>(`/projects/${projectId}`, {
      method: "DELETE",
      headers: wsHeaders(workspaceId),
    }),

  listRepositories: (workspaceId: string) =>
    apiRequest<{ repositories: Repository[] }>("/repositories", {
      headers: wsHeaders(workspaceId),
    }),

  connectRepository: (
    workspaceId: string,
    payload: {
      owner: string;
      name: string;
      visibility: RepositoryVisibility;
      defaultBranch: string;
      htmlUrl?: string | null;
    },
  ) =>
    apiRequest<{ repository: Repository }>("/repositories", {
      method: "POST",
      headers: wsHeaders(workspaceId),
      body: payload,
    }),

  disconnectRepository: (workspaceId: string, repositoryId: string) =>
    apiRequest<{ message: string }>(`/repositories/${repositoryId}`, {
      method: "DELETE",
      headers: wsHeaders(workspaceId),
    }),

  listTeam: (workspaceId: string) =>
    apiRequest<{ members: TeamMember[]; invitations: TeamInvitation[] }>(
      "/team",
      { headers: wsHeaders(workspaceId) },
    ),

  inviteMember: (
    workspaceId: string,
    payload: { email: string; role: WorkspaceRole },
  ) =>
    apiRequest<{ invitation: TeamInvitation; message: string }>(
      "/team/invitations",
      {
        method: "POST",
        headers: wsHeaders(workspaceId),
        body: payload,
      },
    ),

  acceptInvitation: (token: string) =>
    apiRequest<{
      workspace: { id: string; name: string; slug: string };
      role: WorkspaceRole;
      message: string;
    }>("/team/invitations/accept", {
      method: "POST",
      body: { token },
    }),

  revokeInvitation: (workspaceId: string, invitationId: string) =>
    apiRequest<{ message: string }>(`/team/invitations/${invitationId}`, {
      method: "DELETE",
      headers: wsHeaders(workspaceId),
    }),

  updateMemberRole: (
    workspaceId: string,
    memberId: string,
    role: WorkspaceRole,
  ) =>
    apiRequest<{ member: TeamMember; message: string }>(
      `/team/members/${memberId}`,
      {
        method: "PATCH",
        headers: wsHeaders(workspaceId),
        body: { role },
      },
    ),

  removeMember: (workspaceId: string, memberId: string) =>
    apiRequest<{ message: string }>(`/team/members/${memberId}`, {
      method: "DELETE",
      headers: wsHeaders(workspaceId),
    }),
};
