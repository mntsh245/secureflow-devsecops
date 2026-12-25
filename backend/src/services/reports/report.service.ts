import type { ReportFormat, ReportType } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { recordAuditEvent } from "../audit.service";

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Generates a valid, dependency-free single-page PDF document from lines of text.
 */
export function buildSimplePdfBuffer(title: string, lines: string[]): Buffer {
  const allLines = [title, "", ...lines].slice(0, 48);
  const contentOps = [
    "BT",
    "/F1 11 Tf",
    "40 760 Td",
    "14 TL",
    ...allLines.map((line, index) =>
      index === 0
        ? `(${escapePdfText(line)}) Tj`
        : `T* (${escapePdfText(line.slice(0, 95))}) Tj`,
    ),
    "ET",
  ].join("\n");

  const objects: string[] = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    `5 0 obj << /Length ${Buffer.byteLength(contentOps, "utf8")} >> stream\n${contentOps}\nendstream endobj`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj + "\n";
  }
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

export function formatReportPayload(
  type: ReportType,
  format: ReportFormat,
  title: string,
  rows: Array<Record<string, unknown>>,
): { contentType: string; extension: string; body: Buffer } {
  if (format === "JSON") {
    return {
      contentType: "application/json; charset=utf-8",
      extension: "json",
      body: Buffer.from(
        JSON.stringify({ reportType: type, title, generatedAt: new Date().toISOString(), rows }, null, 2),
        "utf8",
      ),
    };
  }

  if (format === "CSV") {
    const headers =
      rows.length > 0 ? Object.keys(rows[0]) : ["message"];
    const lines =
      rows.length > 0
        ? [
            headers.join(","),
            ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(",")),
          ]
        : ["message", `"No records found for ${type}"`];
    return {
      contentType: "text/csv; charset=utf-8",
      extension: "csv",
      body: Buffer.from(lines.join("\n"), "utf8"),
    };
  }

  const lines =
    rows.length > 0
      ? rows.map((row) =>
          Object.entries(row)
            .slice(0, 4)
            .map(([k, v]) => `${k}: ${String(v ?? "")}`)
            .join(" | "),
        )
      : [`No records available for ${type}.`];

  return {
    contentType: "application/pdf",
    extension: "pdf",
    body: buildSimplePdfBuffer(title, lines),
  };
}

export async function createReportRecord(
  workspaceId: string,
  requestedById: string,
  input: { projectId?: string; type: ReportType; format: ReportFormat },
  ipAddress?: string,
) {
  if (input.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, workspaceId },
      select: { id: true },
    });
    if (!project) {
      throw new AppError("Project not found in workspace", 404, "NOT_FOUND");
    }
  }

  const report = await prisma.report.create({
    data: {
      workspaceId,
      projectId: input.projectId ?? null,
      type: input.type,
      format: input.format,
      status: "COMPLETED",
      requestedById,
      generatedAt: new Date(),
    },
    include: {
      project: { select: { id: true, name: true } },
      requestedBy: { select: { id: true, name: true, email: true } },
    },
  });

  await recordAuditEvent({
    workspaceId,
    actorUserId: requestedById,
    action: "report.generated",
    resourceType: "report",
    resourceId: report.id,
    metadata: { type: input.type, format: input.format },
    ipAddress,
  });

  return report;
}

export async function buildReportDownload(
  workspaceId: string,
  reportId: string,
) {
  const report = await prisma.report.findFirst({
    where: { id: reportId, workspaceId },
    include: {
      project: { select: { id: true, name: true } },
    },
  });
  if (!report) {
    throw new AppError("Report not found", 404, "NOT_FOUND");
  }

  const scope = {
    workspaceId,
    ...(report.projectId ? { projectId: report.projectId } : {}),
  };

  let rows: Array<Record<string, unknown>> = [];

  if (report.type === "VULNERABILITY" || report.type === "SECURITY_SUMMARY" || report.type === "PROJECT_SECURITY") {
    const findings = await prisma.finding.findMany({
      where: scope,
      orderBy: { detectedAt: "desc" },
      take: 200,
      select: {
        title: true,
        severity: true,
        status: true,
        scanner: true,
        cveId: true,
        filePath: true,
        detectedAt: true,
      },
    });
    rows = findings.map((f) => ({
      title: f.title,
      severity: f.severity,
      status: f.status,
      scanner: f.scanner,
      cve: f.cveId ?? "",
      location: f.filePath ?? "",
      detectedAt: f.detectedAt.toISOString(),
    }));
  } else if (report.type === "PIPELINE") {
    const pipelines = await prisma.pipeline.findMany({
      where: scope,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { name: true, branch: true, status: true, triggerType: true, createdAt: true },
    });
    rows = pipelines.map((p) => ({
      name: p.name,
      branch: p.branch,
      status: p.status,
      trigger: p.triggerType,
      createdAt: p.createdAt.toISOString(),
    }));
  } else if (report.type === "DEPLOYMENT") {
    const deployments = await prisma.deployment.findMany({
      where: scope,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { environment: true, imageTag: true, imageDigest: true, status: true, createdAt: true },
    });
    rows = deployments.map((d) => ({
      environment: d.environment,
      imageTag: d.imageTag,
      imageDigest: d.imageDigest,
      status: d.status,
      createdAt: d.createdAt.toISOString(),
    }));
  } else {
    const [projects, openFindings, pipelines, deployments] = await prisma.$transaction([
      prisma.project.count({ where: { workspaceId } }),
      prisma.finding.count({ where: { ...scope, status: "OPEN" } }),
      prisma.pipeline.count({ where: scope }),
      prisma.deployment.count({ where: scope }),
    ]);
    rows = [{ projects, openFindings, pipelines, deployments, exportedAt: new Date().toISOString() }];
  }

  const title = `SecureFlow ${report.type.replace(/_/g, " ")} Report`;
  const formatted = formatReportPayload(report.type, report.format, title, rows);
  const filename = `secureflow-${report.type.toLowerCase()}-${report.id.slice(0, 8)}.${formatted.extension}`;

  return { ...formatted, filename };
}
