import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { recordAuditEvent } from "../services/audit.service";
import { normalizeScannerReport } from "../services/security/normalizer.service";
import {
  DEFAULT_POLICY_THRESHOLDS,
  evaluateSecurityPolicy,
} from "../services/security/policyGate.service";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";

export const internalScanResultsSchema = z.object({
  projectId: z.string().uuid(),
  pipelineId: z.string().uuid().optional(),
  type: z.enum(["SAST", "SCA", "SECRETS", "CONTAINER", "DAST"]),
  scanner: z.string().trim().min(1).max(60),
  target: z.string().trim().max(300).optional(),
  reportS3Key: z.string().trim().max(500).optional(),
  durationMs: z.number().int().min(0).optional(),
  unitTestsPassed: z.boolean().optional().default(true),
  rawReport: z.unknown(),
});

export const ingestScanResultsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as z.infer<typeof internalScanResultsSchema>;

    const project = await prisma.project.findUnique({
      where: { id: body.projectId },
      include: {
        workspace: { include: { securityPolicy: true } },
      },
    });
    if (!project) {
      throw new AppError("Project not found", 404, "NOT_FOUND");
    }

    const normalized = normalizeScannerReport(
      body.scanner,
      body.type,
      body.rawReport,
    );

    const policy = project.workspace.securityPolicy ?? DEFAULT_POLICY_THRESHOLDS;
    const evaluation = evaluateSecurityPolicy(
      normalized,
      policy,
      body.unitTestsPassed,
    );

    const now = new Date();
    const scan = await prisma.scan.create({
      data: {
        workspaceId: project.workspaceId,
        projectId: project.id,
        pipelineId: body.pipelineId ?? null,
        type: body.type,
        scanner: body.scanner,
        status: "COMPLETED",
        target: body.target ?? null,
        reportS3Key: body.reportS3Key ?? null,
        startedAt: now,
        completedAt: now,
        durationMs: body.durationMs ?? null,
      },
    });

    // Deduplicate findings per (projectId, fingerprint).
    let createdCount = 0;
    let deduplicatedCount = 0;

    for (const item of normalized) {
      const existing = await prisma.finding.findUnique({
        where: {
          projectId_fingerprint: {
            projectId: project.id,
            fingerprint: item.fingerprint,
          },
        },
        select: { id: true },
      });

      if (existing) {
        await prisma.finding.update({
          where: { id: existing.id },
          data: {
            scanId: scan.id,
            description: item.description,
            severity: item.severity,
          },
        });
        deduplicatedCount += 1;
      } else {
        const created = await prisma.finding.create({
          data: {
            workspaceId: project.workspaceId,
            projectId: project.id,
            scanId: scan.id,
            fingerprint: item.fingerprint,
            title: item.title,
            description: item.description,
            severity: item.severity,
            status: "OPEN",
            scanner: item.scanner,
            category: item.category,
            cveId: item.cveId,
            filePath: item.filePath,
            lineNumber: item.lineNumber,
            packageName: item.packageName,
            remediation: item.remediation,
            referenceUrl: item.referenceUrl,
          },
        });
        await prisma.findingStatusHistory.create({
          data: {
            findingId: created.id,
            toStatus: "OPEN",
            note: `Detected by ${item.scanner}`,
          },
        });
        createdCount += 1;
      }
    }

    await recordAuditEvent({
      workspaceId: project.workspaceId,
      action: "scan.ingested",
      resourceType: "scan",
      resourceId: scan.id,
      metadata: {
        scanner: body.scanner,
        type: body.type,
        total: normalized.length,
        created: createdCount,
        deduplicated: deduplicatedCount,
        gateDecision: evaluation.decision,
      },
    });

    res.status(201).json({
      scan,
      summary: {
        total: normalized.length,
        created: createdCount,
        deduplicated: deduplicatedCount,
      },
      policyGate: evaluation,
    });
  },
);
