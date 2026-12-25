import crypto from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { prisma } from "../src/config/prisma";
import { verifyGitHubWebhookSignature } from "../src/services/github/githubApp.service";
import {
  mapGitHubStatusToPipelineStatus,
  processGitHubWebhook,
} from "../src/services/github/webhook.service";

describe("GitHub Webhook Signature & Status Mapping", () => {
  it("verifies valid HMAC-SHA256 signatures and rejects tampered payloads", () => {
    const secret = "test-webhook-secret-123456";
    const body = Buffer.from(JSON.stringify({ action: "completed" }), "utf8");
    const validSig =
      "sha256=" +
      crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyGitHubWebhookSignature(body, validSig, secret)).toBe(true);
    expect(
      verifyGitHubWebhookSignature(
        Buffer.from('{"action":"tampered"}', "utf8"),
        validSig,
        secret,
      ),
    ).toBe(false);
    expect(verifyGitHubWebhookSignature(body, undefined, secret)).toBe(false);
    expect(verifyGitHubWebhookSignature(body, "sha1=invalid", secret)).toBe(
      false,
    );
  });

  it("maps GitHub workflow_run statuses and conclusions accurately", () => {
    expect(mapGitHubStatusToPipelineStatus("queued", null)).toBe("QUEUED");
    expect(mapGitHubStatusToPipelineStatus("in_progress", null)).toBe(
      "RUNNING",
    );
    expect(mapGitHubStatusToPipelineStatus("completed", "success")).toBe(
      "SUCCEEDED",
    );
    expect(mapGitHubStatusToPipelineStatus("completed", "failure")).toBe(
      "FAILED",
    );
    expect(mapGitHubStatusToPipelineStatus("completed", "cancelled")).toBe(
      "CANCELLED",
    );
    expect(
      mapGitHubStatusToPipelineStatus("completed", "action_required"),
    ).toBe("BLOCKED");
  });

  it("deduplicates already-received webhook delivery IDs", async () => {
    vi.spyOn(prisma.webhookEvent, "findUnique").mockResolvedValue({
      id: "existing-event-id",
    } as never);
    const createSpy = vi.spyOn(prisma.webhookEvent, "create");

    const result = await processGitHubWebhook(
      "delivery-dup-001",
      "workflow_run",
      Buffer.from("{}"),
      {},
    );

    expect(result.duplicate).toBe(true);
    expect(createSpy).not.toHaveBeenCalled();
  });
});

describe("GitHub Webhook & Internal Ingestion Endpoints", () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects webhooks with invalid signature when secret is configured", async () => {
    const prev = env.GITHUB_WEBHOOK_SECRET;
    env.GITHUB_WEBHOOK_SECRET = "super-secret-webhook-key-1234";
    try {
      const res = await request(app)
        .post("/api/v1/integrations/github/webhook")
        .set("X-GitHub-Delivery", "del-123")
        .set("X-GitHub-Event", "ping")
        .set("X-Hub-Signature-256", "sha256=" + "0".repeat(64))
        .send({ zen: "Keep it logically awesome." });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("INVALID_SIGNATURE");
    } finally {
      env.GITHUB_WEBHOOK_SECRET = prev;
    }
  });

  it("rejects unauthorized internal pipeline ingestion requests", async () => {
    const prev = env.INTERNAL_INGEST_SECRET;
    env.INTERNAL_INGEST_SECRET = "internal-secret-token-123456";
    try {
      const res = await request(app)
        .post("/api/v1/internal/pipeline-events")
        .set("X-SecureFlow-Internal-Secret", "wrong-secret")
        .send({
          pipelineId: "55555555-5555-4555-8555-555555555555",
          status: "RUNNING",
        });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    } finally {
      env.INTERNAL_INGEST_SECRET = prev;
    }
  });
});
