export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "SecureFlow DevSecOps REST API",
    version: "1.0.0",
    description:
      "Enterprise-grade DevSecOps management API. State-changing cookie-authenticated requests require the X-CSRF-Token header matching the sf_csrf cookie. Workspace-scoped endpoints require X-Workspace-Id.",
  },
  servers: [{ url: "/api/v1", description: "Version 1 REST API" }],
  tags: [
    { name: "Health" },
    { name: "Auth" },
    { name: "Users" },
    { name: "Workspaces" },
    { name: "Projects" },
    { name: "Repositories" },
    { name: "Team" },
    { name: "Integrations" },
    { name: "Pipelines" },
    { name: "Scans" },
    { name: "Findings" },
    { name: "Deployments" },
    { name: "Reports" },
    { name: "Audit Logs" },
    { name: "Notifications" },
  ],
  components: {
    securitySchemes: {
      sessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: "sf_session",
      },
      csrfHeader: {
        type: "apiKey",
        in: "header",
        name: "X-CSRF-Token",
      },
      workspaceHeader: {
        type: "apiKey",
        in: "header",
        name: "X-Workspace-Id",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              details: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    field: { type: "string" },
                    message: { type: "string" },
                  },
                },
              },
            },
            required: ["code", "message"],
          },
        },
        required: ["error"],
      },
      HealthResponse: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["ok", "degraded"] },
          database: { type: "string", enum: ["connected", "disconnected"] },
          timestamp: { type: "string", format: "date-time" },
        },
        required: ["status", "database", "timestamp"],
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "API and PostgreSQL health check",
        responses: {
          "200": {
            description: "API and database healthy",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
          "503": { description: "Database unreachable" },
        },
      },
    },
    "/auth/csrf": {
      get: {
        tags: ["Auth"],
        summary: "Issue double-submit CSRF cookie and token",
        responses: { "200": { description: "CSRF token issued" } },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user account",
        security: [{ csrfHeader: [] }],
        responses: {
          "201": { description: "Account created" },
          "400": { description: "Validation failed" },
          "409": { description: "Email already exists" },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Authenticate with email and password",
        security: [{ csrfHeader: [] }],
        responses: {
          "200": { description: "Authenticated; HttpOnly session cookie set" },
          "401": { description: "Invalid credentials" },
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Revoke current session and clear cookies",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "200": { description: "Logged out" } },
      },
    },
    "/auth/logout-all": {
      post: {
        tags: ["Auth"],
        summary: "Revoke all active sessions for current user",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "200": { description: "All sessions revoked" } },
      },
    },
    "/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Rotate current session token",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "200": { description: "Session rotated" } },
      },
    },
    "/auth/verify-email": {
      post: {
        tags: ["Auth"],
        summary: "Verify account email using time-limited token",
        security: [{ csrfHeader: [] }],
        responses: { "200": { description: "Email verified" } },
      },
    },
    "/auth/forgot-password": {
      post: {
        tags: ["Auth"],
        summary: "Request password reset link (non-enumerating)",
        security: [{ csrfHeader: [] }],
        responses: { "200": { description: "Generic confirmation returned" } },
      },
    },
    "/auth/reset-password": {
      post: {
        tags: ["Auth"],
        summary: "Reset password with token and revoke all sessions",
        security: [{ csrfHeader: [] }],
        responses: { "200": { description: "Password reset" } },
      },
    },
    "/users/me": {
      get: {
        tags: ["Users"],
        summary: "Get authenticated user profile",
        security: [{ sessionCookie: [] }],
        responses: {
          "200": { description: "Current user" },
          "401": { description: "Unauthorized" },
        },
      },
      patch: {
        tags: ["Users"],
        summary: "Update display name",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "200": { description: "Profile updated" } },
      },
    },
    "/users/me/change-password": {
      post: {
        tags: ["Users"],
        summary: "Change password and revoke other sessions",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "200": { description: "Password updated" } },
      },
    },
    "/users/me/sessions": {
      get: {
        tags: ["Users"],
        summary: "List active sessions",
        security: [{ sessionCookie: [] }],
        responses: { "200": { description: "Active sessions list" } },
      },
    },
    "/users/me/sessions/{id}": {
      delete: {
        tags: ["Users"],
        summary: "Revoke a specific session",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "200": { description: "Session revoked" } },
      },
    },
    "/workspaces": {
      get: {
        tags: ["Workspaces"],
        summary: "List workspaces for current user",
        security: [{ sessionCookie: [] }],
        responses: { "200": { description: "Workspaces list" } },
      },
      post: {
        tags: ["Workspaces"],
        summary: "Create a workspace (creator becomes ADMIN)",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "201": { description: "Workspace created" } },
      },
    },
    "/workspaces/{id}": {
      get: {
        tags: ["Workspaces"],
        summary: "Get workspace details",
        security: [{ sessionCookie: [] }],
        responses: { "200": { description: "Workspace details" } },
      },
      patch: {
        tags: ["Workspaces"],
        summary: "Update workspace details or security policy (ADMIN)",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "200": { description: "Workspace updated" } },
      },
      delete: {
        tags: ["Workspaces"],
        summary: "Delete workspace (ADMIN)",
        security: [{ sessionCookie: [], csrfHeader: [] }],
        responses: { "200": { description: "Workspace deleted" } },
      },
    },
    "/workspaces/{id}/summary": {
      get: {
        tags: ["Workspaces"],
        summary: "Get real PostgreSQL workspace summary metrics",
        security: [{ sessionCookie: [] }],
        responses: { "200": { description: "Workspace summary" } },
      },
    },
    "/projects": {
      get: {
        tags: ["Projects"],
        summary: "List workspace projects (filterable)",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Projects list" } },
      },
      post: {
        tags: ["Projects"],
        summary: "Create project (ADMIN)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "201": { description: "Project created" } },
      },
    },
    "/projects/{id}": {
      get: {
        tags: ["Projects"],
        summary: "Get project details",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Project details" } },
      },
      patch: {
        tags: ["Projects"],
        summary: "Update/archive project (ADMIN)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "200": { description: "Project updated" } },
      },
      delete: {
        tags: ["Projects"],
        summary: "Delete project (ADMIN)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "200": { description: "Project deleted" } },
      },
    },
    "/repositories": {
      get: {
        tags: ["Repositories"],
        summary: "List registered repositories",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Repositories list" } },
      },
      post: {
        tags: ["Repositories"],
        summary: "Register repository (ADMIN, DEVELOPER)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "201": { description: "Repository registered" } },
      },
    },
    "/team": {
      get: {
        tags: ["Team"],
        summary: "List workspace members and pending invitations",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Members & invitations" } },
      },
    },
    "/team/invitations": {
      post: {
        tags: ["Team"],
        summary: "Invite member by email (ADMIN)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "201": { description: "Invitation created" } },
      },
    },
    "/integrations": {
      get: {
        tags: ["Integrations"],
        summary: "List workspace integration statuses (no secrets exposed)",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Integrations list" } },
      },
    },
    "/pipelines": {
      get: {
        tags: ["Pipelines"],
        summary: "List workspace pipelines",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Pipelines list" } },
      },
    },
    "/pipelines/dispatch": {
      post: {
        tags: ["Pipelines"],
        summary: "Dispatch pipeline workflow (activates in Phase 6)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "501": { description: "Scheduled for Phase 6" } },
      },
    },
    "/scans": {
      get: {
        tags: ["Scans"],
        summary: "List security scans",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Scans list" } },
      },
    },
    "/scans/dispatch": {
      post: {
        tags: ["Scans"],
        summary: "Dispatch security scan (activates in Phase 7)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "501": { description: "Scheduled for Phase 7" } },
      },
    },
    "/findings": {
      get: {
        tags: ["Findings"],
        summary: "List security findings with filters",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Findings list" } },
      },
    },
    "/findings/{id}/status": {
      patch: {
        tags: ["Findings"],
        summary: "Update finding status (ADMIN, DEVELOPER)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "200": { description: "Finding status updated" } },
      },
    },
    "/findings/{id}/accept-risk": {
      post: {
        tags: ["Findings"],
        summary:
          "Record audited risk acceptance with justification & expiration (ADMIN)",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "200": { description: "Risk acceptance recorded" } },
      },
    },
    "/deployments": {
      get: {
        tags: ["Deployments"],
        summary: "List deployments",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Deployments list" } },
      },
    },
    "/reports": {
      get: {
        tags: ["Reports"],
        summary: "List security reports",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Reports list" } },
      },
    },
    "/audit-logs": {
      get: {
        tags: ["Audit Logs"],
        summary: "List append-only workspace audit logs (ADMIN)",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: {
          "200": { description: "Audit log records" },
          "403": { description: "ADMIN role required" },
        },
      },
    },
    "/notifications": {
      get: {
        tags: ["Notifications"],
        summary: "List user notifications for active workspace",
        security: [{ sessionCookie: [], workspaceHeader: [] }],
        responses: { "200": { description: "Notifications & unread count" } },
      },
    },
    "/notifications/{id}/read": {
      patch: {
        tags: ["Notifications"],
        summary: "Mark notification as read",
        security: [{ sessionCookie: [], csrfHeader: [], workspaceHeader: [] }],
        responses: { "200": { description: "Notification marked read" } },
      },
    },
  },
} as const;
