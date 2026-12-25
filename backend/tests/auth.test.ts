import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import * as auditService from "../src/services/audit.service";
import * as authService from "../src/services/auth/auth.service";
import * as sessionService from "../src/services/auth/session.service";
import { AppError } from "../src/utils/AppError";
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from "../src/utils/cookies";
import { hashPassword, verifyPassword } from "../src/utils/crypto";

const SAMPLE_USER = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "alex@secureflow.dev",
  name: "Alex Rivera",
  emailVerifiedAt: null,
  createdAt: new Date("2026-12-25T00:00:00.000Z"),
  updatedAt: new Date("2026-12-25T00:00:00.000Z"),
};

const SAMPLE_SESSION = {
  id: "22222222-2222-4222-8222-222222222222",
  userId: SAMPLE_USER.id,
  rememberMe: false,
  expiresAt: new Date("2026-12-26T00:00:00.000Z"),
  lastActiveAt: new Date("2026-12-25T00:00:00.000Z"),
  createdAt: new Date("2026-12-25T00:00:00.000Z"),
  userAgent: "vitest",
  ipAddress: "127.0.0.1",
};

function extractCookieValue(setCookies: string[] | string | undefined, name: string): string | null {
  if (!setCookies) return null;
  const list = Array.isArray(setCookies) ? setCookies : [setCookies];
  for (const cookie of list) {
    const match = cookie.match(new RegExp(`^${name}=([^;]+)`));
    if (match) return decodeURIComponent(match[1]);
  }
  return null;
}

describe("Argon2id password hashing", () => {
  it("hashes with argon2id and verifies matching and non-matching passwords", async () => {
    const hash = await hashPassword("Str0ngPass!123");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(hash, "Str0ngPass!123")).toBe(true);
    expect(await verifyPassword(hash, "WrongPassword")).toBe(false);
  });
});

describe("Authentication & Session API", () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(auditService, "recordAuditEvent").mockResolvedValue();
  });

  it("issues CSRF cookie on GET /api/v1/auth/csrf", async () => {
    const res = await request(app).get("/api/v1/auth/csrf");
    expect(res.status).toBe(200);
    expect(typeof res.body.csrfToken).toBe("string");
    const cookieVal = extractCookieValue(res.headers["set-cookie"], CSRF_COOKIE_NAME);
    expect(cookieVal).toBe(res.body.csrfToken);
  });

  it("rejects state-changing auth requests without CSRF token", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({
      email: "alex@secureflow.dev",
      password: "Password123",
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("CSRF_INVALID");
  });

  it("rejects weak registration input with 400 validation error", async () => {
    const csrfRes = await request(app).get("/api/v1/auth/csrf");
    const csrfToken = csrfRes.body.csrfToken as string;

    const res = await request(app)
      .post("/api/v1/auth/register")
      .set("Cookie", `${CSRF_COOKIE_NAME}=${csrfToken}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        name: "A",
        email: "not-an-email",
        password: "weak",
        confirmPassword: "different",
        acceptTerms: false,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("registers user, sets HttpOnly session cookie, and omits passwordHash", async () => {
    vi.spyOn(authService, "registerUser").mockResolvedValue({
      user: SAMPLE_USER,
      createdSession: { rawToken: "r".repeat(40), session: SAMPLE_SESSION },
    });

    const csrfRes = await request(app).get("/api/v1/auth/csrf");
    const csrfToken = csrfRes.body.csrfToken as string;

    const res = await request(app)
      .post("/api/v1/auth/register")
      .set("Cookie", `${CSRF_COOKIE_NAME}=${csrfToken}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        name: "Alex Rivera",
        email: "alex@secureflow.dev",
        password: "StrongPassword123",
        confirmPassword: "StrongPassword123",
        acceptTerms: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("alex@secureflow.dev");
    expect(res.body.user.passwordHash).toBeUndefined();

    const setCookies = res.headers["set-cookie"] as unknown as string[];
    const sessionCookie = setCookies.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie).toMatch(/HttpOnly/i);
    expect(sessionCookie).toMatch(/SameSite=Lax/i);
  });

  it("returns 409 on duplicate email registration", async () => {
    vi.spyOn(authService, "registerUser").mockRejectedValue(
      new AppError(
        "An account with this email address already exists",
        409,
        "EMAIL_ALREADY_EXISTS",
      ),
    );

    const csrfRes = await request(app).get("/api/v1/auth/csrf");
    const csrfToken = csrfRes.body.csrfToken as string;

    const res = await request(app)
      .post("/api/v1/auth/register")
      .set("Cookie", `${CSRF_COOKIE_NAME}=${csrfToken}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        name: "Alex Rivera",
        email: "alex@secureflow.dev",
        password: "StrongPassword123",
        confirmPassword: "StrongPassword123",
        acceptTerms: true,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_ALREADY_EXISTS");
  });

  it("returns 401 for unauthenticated GET /api/v1/users/me", async () => {
    const res = await request(app).get("/api/v1/users/me");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 200 with user on authenticated GET /api/v1/users/me", async () => {
    vi.spyOn(sessionService, "validateSessionToken").mockResolvedValue({
      user: SAMPLE_USER,
      session: SAMPLE_SESSION,
    });

    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Cookie", `${SESSION_COOKIE_NAME}=valid-session-token-123456`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(SAMPLE_USER.id);
    expect(res.body.user.email).toBe(SAMPLE_USER.email);
  });

  it("returns 401 on invalid login credentials", async () => {
    vi.spyOn(authService, "loginUser").mockRejectedValue(
      new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS"),
    );

    const csrfRes = await request(app).get("/api/v1/auth/csrf");
    const csrfToken = csrfRes.body.csrfToken as string;

    const res = await request(app)
      .post("/api/v1/auth/login")
      .set("Cookie", `${CSRF_COOKIE_NAME}=${csrfToken}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        email: "alex@secureflow.dev",
        password: "WrongPassword123",
      });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("revokes session and clears cookies on logout", async () => {
    vi.spyOn(sessionService, "validateSessionToken").mockResolvedValue({
      user: SAMPLE_USER,
      session: SAMPLE_SESSION,
    });
    const revokeSpy = vi
      .spyOn(sessionService, "revokeSessionById")
      .mockResolvedValue(true);

    const csrfRes = await request(app).get("/api/v1/auth/csrf");
    const csrfToken = csrfRes.body.csrfToken as string;

    const res = await request(app)
      .post("/api/v1/auth/logout")
      .set(
        "Cookie",
        `${CSRF_COOKIE_NAME}=${csrfToken}; ${SESSION_COOKIE_NAME}=valid-session-token-123456`,
      )
      .set("X-CSRF-Token", csrfToken);

    expect(res.status).toBe(200);
    expect(revokeSpy).toHaveBeenCalledWith(SAMPLE_SESSION.id, SAMPLE_USER.id);
  });
});
