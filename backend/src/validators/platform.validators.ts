import { z } from "zod";

export const auditLogsQuerySchema = z.object({
  action: z.string().trim().max(100).optional(),
  resourceType: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const notificationsQuerySchema = z.object({
  unreadOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export const listPipelinesQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  status: z
    .enum(["QUEUED", "RUNNING", "SUCCEEDED", "FAILED", "BLOCKED", "CANCELLED"])
    .optional(),
});

export const dispatchPipelineSchema = z.object({
  projectId: z.string().uuid(),
  branch: z.string().trim().min(1).max(100).default("main"),
});

export const listScansQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  type: z.enum(["SAST", "SCA", "SECRETS", "CONTAINER", "DAST"]).optional(),
  status: z.enum(["QUEUED", "RUNNING", "COMPLETED", "FAILED"]).optional(),
});

export const dispatchScanSchema = z.object({
  projectId: z.string().uuid(),
  type: z.enum(["SAST", "SCA", "SECRETS", "CONTAINER", "DAST"]),
  target: z.string().trim().max(300).optional(),
});

export const listFindingsQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"]).optional(),
  status: z
    .enum(["OPEN", "IN_PROGRESS", "RESOLVED", "ACCEPTED_RISK"])
    .optional(),
  scanner: z.string().trim().max(60).optional(),
  category: z.string().trim().max(80).optional(),
});

export const updateFindingStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]),
  note: z.string().trim().max(500).optional(),
});

export const acceptRiskSchema = z.object({
  justification: z
    .string()
    .trim()
    .min(15, "Risk acceptance justification must be at least 15 characters")
    .max(1000),
  expiresAt: z
    .string()
    .datetime({ message: "expiresAt must be a valid ISO-8601 datetime" })
    .refine(
      (value) => new Date(value).getTime() > Date.now(),
      "Risk acceptance expiration date must be in the future",
    ),
});

export const listDeploymentsQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  environment: z.enum(["development", "staging", "production"]).optional(),
  status: z
    .enum([
      "PENDING_APPROVAL",
      "APPROVED",
      "DEPLOYING",
      "SUCCEEDED",
      "FAILED",
      "ROLLED_BACK",
    ])
    .optional(),
});

export const dispatchDeploymentSchema = z.object({
  projectId: z.string().uuid(),
  environment: z.enum(["development", "staging", "production"]),
  imageDigest: z
    .string()
    .trim()
    .regex(/^sha256:[a-f0-9]{64}$/, "Must be an immutable sha256 image digest"),
});

export const generateReportSchema = z.object({
  projectId: z.string().uuid().optional(),
  type: z.enum([
    "SECURITY_SUMMARY",
    "VULNERABILITY",
    "PIPELINE",
    "DEPLOYMENT",
    "PROJECT_SECURITY",
    "MONTHLY_TREND",
  ]),
  format: z.enum(["PDF", "CSV", "JSON"]),
});
