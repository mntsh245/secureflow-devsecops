import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";
import * as auditService from "../src/services/audit.service";
import * as sessionService from "../src/services/auth/session.service";
import * as notificationService from "../src/services/notifications/notification.service";
import * as platformService from "../src/services/platform.service";
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from "../src/utils/cookies";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const WORKSPACE_ID = "33333333-3333-4333-8333-333333333333";
const FINDING_ID = "88888888-8888-4888-8888-888888888888";
const PROJECT_ID = "55555555-5555-4555-8555-555555555555";
const CSRF_TOKEN = "csrf-phase5-test-token-12345";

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

function mockMembership(role: "ADMIN" | "DEVELOPER" | "VIEWER") {
  vi.spyOn(prisma.workspaceMember, "findUnique").mockResolvedValue({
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
  } as never);
}

describe("Phase 5 Platform APIs & OpenAPI", () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(sessionService, "validateSessionToken").mockResolvedValue({
      user: AUTH_USER,
      session: AUTH_SESSION,
    });
  });

  it("serves OpenAPI 3.1 specification at /api/v1/openapi.json", async () => {
    const res = await request(app).get("/api/v1/openapi.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.1.0");
    expect(res.body.paths["/findings/{id}/accept-risk"]).toBeDefined();
    expect(res.body.paths["/audit-logs"]).toBeDefined();
  });

  it("restricts GET /api/v1/audit-logs to ADMIN role", async () => {
    mockMembership("DEVELOPER");
    const denied = await request(app)
      .get("/api/v1/audit-logs")
      .set("Cookie", authCookies())
      .set("X-Workspace-Id", WORKSPACE_ID);
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe("INSUFFICIENT_ROLE");

    mockMembership("ADMIN");
    vi.spyOn(auditService, "listAuditLogs").mockResolvedValue([]);
    const allowed = await request(app)
      .get("/api/v1/audit-logs")
      .set("Cookie", authCookies())
      .set("X-Workspace-Id", WORKSPACE_ID);
    expect(allowed.status).toBe(200);
    expect(allowed.body.auditLogs).toEqual([]);
  });

  it("returns user notifications and unread count", async () => {
    mockMembership("VIEWER");
    vi.spyOn(notificationService, "listNotifications").mockResolvedValue({
      notifications: [],
      unreadCount: 0,
    });

    const res = await request(app)
      .get("/api/v1/notifications")
      .set("Cookie", authCookies())
      .set("X-Workspace-Id", WORKSPACE_ID);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ notifications: [], unreadCount: 0 });
  });

  it("validates risk acceptance justification and future expiration date", async () => {
    mockMembership("ADMIN");

    const invalid = await request(app)
      .post(`/api/v1/findings/${FINDING_ID}/accept-risk`)
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({
        justification: "too short",
        expiresAt: "2020-01-01T00:00:00.000Z",
      });

    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");

    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    vi.spyOn(platformService, "acceptFindingRisk").mockResolvedValue({
      id: FINDING_ID,
      status: "ACCEPTED_RISK",
    } as never);

    const valid = await request(app)
      .post(`/api/v1/findings/${FINDING_ID}/accept-risk`)
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({
        justification:
          "Mitigated via WAF rule pending upstream dependency release next sprint.",
        expiresAt: futureDate,
      });

    expect(valid.status).toBe(200);
    expect(valid.body.finding.status).toBe("ACCEPTED_RISK");
  });

  it("allows DEVELOPER to update finding status but forbids VIEWER", async () => {
    mockMembership("VIEWER");
    const denied = await request(app)
      .patch(`/api/v1/findings/${FINDING_ID}/status`)
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({ status: "IN_PROGRESS" });
    expect(denied.status).toBe(403);

    mockMembership("DEVELOPER");
    vi.spyOn(platformService, "updateFindingStatus").mockResolvedValue({
      id: FINDING_ID,
      status: "IN_PROGRESS",
    } as never);
    const allowed = await request(app)
      .patch(`/api/v1/findings/${FINDING_ID}/status`)
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({ status: "IN_PROGRESS", note: "Working on patch" });
    expect(allowed.status).toBe(200);
    expect(allowed.body.finding.status).toBe("IN_PROGRESS");
  });

  it("returns honest 501 NOT_IMPLEMENTED for future-phase dispatch endpoints", async () => {
    mockMembership("ADMIN");

    const pipeRes = await request(app)
      .post("/api/v1/pipelines/dispatch")
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({ projectId: PROJECT_ID, branch: "main" });
    expect(pipeRes.status).toBe(501);
    expect(pipeRes.body.error.code).toBe("NOT_IMPLEMENTED");

    const scanRes = await request(app)
      .post("/api/v1/scans/dispatch")
      .set("Cookie", authCookies())
      .set("X-CSRF-Token", CSRF_TOKEN)
      .set("X-Workspace-Id", WORKSPACE_ID)
      .send({ projectId: PROJECT_ID, type: "SAST" });
    expect(scanRes.status).toBe(501);
    expect(scanRes.body.error.code).toBe("NOT_IMPLEMENTED");
  });
});
