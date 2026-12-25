import { apiRequest } from "./api";

export interface AuditLogEntry {
  id: string;
  workspaceId: string | null;
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

function wsHeaders(workspaceId: string): Record<string, string> {
  return { "X-Workspace-Id": workspaceId };
}

export const platformApi = {
  listAuditLogs: (
    workspaceId: string,
    params?: { action?: string; resourceType?: string; limit?: number },
  ) => {
    const query = new URLSearchParams();
    if (params?.action) query.set("action", params.action);
    if (params?.resourceType) query.set("resourceType", params.resourceType);
    if (params?.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiRequest<{ auditLogs: AuditLogEntry[] }>(
      `/audit-logs${qs ? `?${qs}` : ""}`,
      { headers: wsHeaders(workspaceId) },
    );
  },

  listNotifications: (workspaceId: string, unreadOnly = false) =>
    apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>(
      `/notifications${unreadOnly ? "?unreadOnly=true" : ""}`,
      { headers: wsHeaders(workspaceId) },
    ),

  markNotificationRead: (workspaceId: string, notificationId: string) =>
    apiRequest<{ notification: NotificationItem }>(
      `/notifications/${notificationId}/read`,
      { method: "PATCH", headers: wsHeaders(workspaceId) },
    ),
};
