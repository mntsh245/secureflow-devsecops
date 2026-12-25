import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";
import * as auditService from "../src/services/audit.service";
import * as sessionService from "../src/services/auth/session.service";
import * as projectService from "../src/services/workspace/project.service";
import * as repositoryService from "../src/services/workspace/repository.service";
import * as teamService from "../src/services/workspace/team.service";
import * as workspaceService from "../src/services/workspace/workspace.service";
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from "../src/utils/cookies";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const WORKSPACE_ID = "33333333-3333-4333-8333-333333333333";
const OTHER_WORKSPACE_ID = "44444444-4444-4444-8444-444444444444";
const PROJECT_ID = "55555555-5555-4555-8555-555555555555";
const CSRF_TOKEN = "csrf-test-token-1234567890";

const AUTH_USER = {
  id: USER_ID,
  email: "alex@secureflow.dev",
  name: "Alex Rivera",
  emailVerifiedAt: new Date("2026-12-25T00:00:00.000Z"),
  createdAt: new Date("2026-12-25T00:00:00.000Z"),
  updatedAt: new Date("2026-12-25T00:00:00.000Z"),
};

const AUTH_SESSION = {
  id: "22222222-2222-4222-8222-222222222222",
  userId: USER_ID,
  rememberMe: false,
  expiresAt: new Date("2026-12-26T00:00:00.000Z"),
  lastActiveAt: new Date("2026-12-25T00:00:00.000Z"),
  createdAt: new Date("2026-12-25T00:00:00.000Z"),
  userAgent: "vitest",
  ipAddress: "127.0.0.1",
};

function authCookies(): string {
  return `${SESSION_COOKIE_NAME}=valid-session-token-123456; ${CSRF_COOKIE_NAME}=${CSRF_TOKEN}`;
}

function mockMembership(role: "ADMIN" | "DEVELOPER" | "VIEWER" | null) {
  return vi.spyOn(prisma.workspaceMember, "findUnique").mockResolvedValue(
    role
      ? ({
          id: "66666666-6666-4666-8666-666666666666",
          workspaceId: WORKSPACE_ID,
          userId: USER_ID,
          role,
          createdAt: new Date(),
          updatedAt: new Date(),
          workspace: {
            id: WORKSPACE_ID,
            name: "Acme Security",
            slug: "acme-security",
          },
        } as never)
      : null,
  );
}

describe("Workspace RBAC & Resource APIs", () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(auditService, "recordAuditEvent").mockResolvedValue();
    vi.spyOn(sessionService, "validateSessionToken").mockResolvedValue({
      user: AUTH_USER,
      session: AUTH_SESSION,
    });
  });

  it("blocks cross-workspace access when user is not a member", async () => {
    mockMembership(null);

    const res = await request(app)
      .get("/api/v1/projects")
      .set("Cookie", authCookies())
      .set("X-Workspace-Id", OTHER_WORKSPACE_ID);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("WORKSPACE_FORBIDDEN");
  });

  it("forbids VIEWER from creating a project", async () => {
    mockMembership("VIEWER");

    const res = await request(app)
      .post("/api/v1/projects")
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({ name: "Payments API", environment: "development" });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("INSUFFICIENT_ROLE");
  });

  it("allows ADMIN to create a project", async () => {
    mockMembership("ADMIN");
    vi.spyOn(projectService, "createProject").mockResolvedValue({
      id: PROJECT_ID,
      workspaceId: WORKSPACE_ID,
      repositoryId: null,
      name: "Payments API",
      description: "Core billing service",
      environment: "development",
      defaultBranch: "main",
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
      repository: null,
    } as never);

    const res = await request(app)
      .post("/api/v1/projects")
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({
        name: "Payments API",
        description: "Core billing service",
        environment: "development",
      });

    expect(res.status).toBe(201);
    expect(res.body.project.name).toBe("Payments API");
  });

  it("allows DEVELOPER to connect a repository but forbids VIEWER", async () => {
    mockMembership("VIEWER");
    const denied = await request(app)
      .post("/api/v1/repositories")
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({ owner: "acme", name: "api", visibility: "PRIVATE" });
    expect(denied.status).toBe(403);

    mockMembership("DEVELOPER");
    vi.spyOn(repositoryService, "connectRepository").mockResolvedValue({
      id: "77777777-7777-4777-8777-777777777777",
      owner: "acme",
      name: "api",
      fullName: "acme/api",
      visibility: "PRIVATE",
      defaultBranch: "main",
      htmlUrl: "https://github.com/acme/api",
      _count: { projects: 0 },
    } as never);

    const allowed = await request(app)
      .post("/api/v1/repositories")
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({ owner: "acme", name: "api", visibility: "PRIVATE" });
    expect(allowed.status).toBe(201);
    expect(allowed.body.repository.fullName).toBe("acme/api");
  });

  it("forbids non-ADMIN from inviting team members", async () => {
    mockMembership("DEVELOPER");

    const res = await request(app)
      .post("/api/v1/team/invitations")
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({ email: "dev@acme.com", role: "VIEWER" });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("INSUFFICIENT_ROLE");
  });

  it("returns real workspace list and summary for authorized members", async () => {
    mockMembership("ADMIN");
    vi.spyOn(workspaceService, "listUserWorkspaces").mockResolvedValue([
      {
        id: WORKSPACE_ID,
        name: "Acme Security",
        slug: "acme-security",
        role: "ADMIN",
        createdAt: new Date(),
        updatedAt: new Date(),
        counts: { members: 1, projects: 2, repositories: 1 },
        securityPolicy: null,
      },
    ]);
    vi.spyOn(teamService, "listTeam").mockResolvedValue({
      members: [],
      invitations: [],
    });

    const listRes = await request(app)
      .get("/api/v1/workspaces")
      .set("Cookie", authCookies());
    expect(listRes.status).toBe(200);
    expect(listRes.body.workspaces).toHaveLength(1);

    const teamRes = await request(app)
      .get("/api/v1/team")
      .set("Cookie", authCookies())
      .set("X-Workspace-Id", WORKSPACE_ID);
    expect(teamRes.status).toBe(200);
  });

  it("rejects repository URLs outside github.com", async () => {
    mockMembership("ADMIN");

    const res = await request(app)
      .post("/api/v1/repositories")
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({
        owner: "acme",
        name: "api",
        htmlUrl: "https://evil.example.com/acme/api",
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
