import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import * as healthService from "../src/services/health.service";

describe("GET /api/v1/health", () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 200 and connected database status when database is reachable", async () => {
    vi.spyOn(healthService, "getHealthStatus").mockResolvedValue({
      status: "ok",
      database: "connected",
      timestamp: "2026-12-25T00:00:00.000Z",
    });

    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ok",
      database: "connected",
      timestamp: "2026-12-25T00:00:00.000Z",
    });
  });

  it("returns 503 and degraded status when database is unreachable", async () => {
    vi.spyOn(healthService, "getHealthStatus").mockResolvedValue({
      status: "degraded",
      database: "disconnected",
      timestamp: "2026-12-25T00:00:00.000Z",
    });

    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "degraded",
      database: "disconnected",
      timestamp: "2026-12-25T00:00:00.000Z",
    });
  });

  it("rejects unexpected query parameters with 400 validation error", async () => {
    const response = await request(app).get("/api/v1/health?unexpected=true");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 404 for unknown routes", async () => {
    const response = await request(app).get("/api/v1/nonexistent");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
