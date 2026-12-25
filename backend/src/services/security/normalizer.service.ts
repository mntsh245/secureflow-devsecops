import type { FindingSeverity, ScanType } from "@prisma/client";
import { hashToken } from "../../utils/crypto";

export interface NormalizedFinding {
  fingerprint: string;
  title: string;
  description: string;
  severity: FindingSeverity;
  scanner: string;
  category: string | null;
  cveId: string | null;
  filePath: string | null;
  lineNumber: number | null;
  packageName: string | null;
  remediation: string | null;
  referenceUrl: string | null;
}

function mapSeverity(raw: string | undefined): FindingSeverity {
  const s = (raw ?? "").toUpperCase();
  if (s === "CRITICAL" || s === "BLOCKER") return "CRITICAL";
  if (s === "HIGH" || s === "ERROR") return "HIGH";
  if (s === "MEDIUM" || s === "MODERATE" || s === "WARNING") return "MEDIUM";
  if (s === "LOW" || s === "MINOR") return "LOW";
  return "INFO";
}

function makeFingerprint(parts: Array<string | number | null | undefined>): string {
  return hashToken(parts.map((p) => String(p ?? "")).join("|"));
}

/**
 * Redacts potential secrets from text before persistence or display.
 * Ensures Gitleaks findings never leak raw credentials into PostgreSQL or UI.
 */
export function redactSecretValue(value: string | undefined): string {
  if (!value) return "[REDACTED]";
  if (value.length <= 8) return "[REDACTED]";
  return `${value.slice(0, 2)}****[REDACTED]`;
}

export function normalizeSemgrepOutput(payload: unknown): NormalizedFinding[] {
  const data = payload as { results?: Array<Record<string, unknown>> };
  const results = Array.isArray(data?.results) ? data.results : [];

  return results.map((item) => {
    const checkId = String(item.check_id ?? "semgrep-rule");
    const path = typeof item.path === "string" ? item.path : null;
    const start = item.start as { line?: number } | undefined;
    const lineNumber = typeof start?.line === "number" ? start.line : null;
    const extra = (item.extra ?? {}) as {
      message?: string;
      severity?: string;
      metadata?: {
        category?: string;
        references?: string[];
        fix?: string;
      };
    };

    return {
      fingerprint: makeFingerprint(["semgrep", checkId, path, lineNumber]),
      title: checkId.split(".").slice(-2).join(".") || checkId,
      description: String(extra.message ?? `Semgrep rule ${checkId} triggered.`),
      severity: mapSeverity(extra.severity),
      scanner: "semgrep",
      category: extra.metadata?.category ?? "sast",
      cveId: null,
      filePath: path,
      lineNumber,
      packageName: null,
      remediation: extra.metadata?.fix ?? "Review and remediate the flagged source code pattern.",
      referenceUrl: extra.metadata?.references?.[0] ?? null,
    };
  });
}

export function normalizeTrivyOutput(
  payload: unknown,
  scanType: ScanType = "SCA",
): NormalizedFinding[] {
  const data = payload as {
    Results?: Array<{
      Target?: string;
      Vulnerabilities?: Array<{
        VulnerabilityID?: string;
        PkgName?: string;
        InstalledVersion?: string;
        FixedVersion?: string;
        Title?: string;
        Description?: string;
        Severity?: string;
        PrimaryURL?: string;
      }>;
    }>;
  };

  const results = Array.isArray(data?.Results) ? data.Results : [];
  const findings: NormalizedFinding[] = [];

  for (const targetResult of results) {
    const target = targetResult.Target ?? null;
    const vulns = Array.isArray(targetResult.Vulnerabilities)
      ? targetResult.Vulnerabilities
      : [];

    for (const v of vulns) {
      const cveId = v.VulnerabilityID ?? null;
      const pkg = v.PkgName ?? null;
      findings.push({
        fingerprint: makeFingerprint([
          "trivy",
          scanType,
          cveId,
          pkg,
          target,
        ]),
        title: v.Title ?? `${cveId ?? "Vulnerability"} in ${pkg ?? "package"}`,
        description:
          v.Description ??
          `Detected ${cveId ?? "vulnerability"} in ${pkg ?? "dependency"} ${v.InstalledVersion ?? ""}.`,
        severity: mapSeverity(v.Severity),
        scanner: "trivy",
        category: scanType === "CONTAINER" ? "container" : "dependency",
        cveId,
        filePath: target,
        lineNumber: null,
        packageName: pkg
          ? `${pkg}${v.InstalledVersion ? `@${v.InstalledVersion}` : ""}`
          : null,
        remediation: v.FixedVersion
          ? `Upgrade ${pkg ?? "package"} to version ${v.FixedVersion} or later.`
          : "Monitor upstream advisories or apply compensating controls.",
        referenceUrl: v.PrimaryURL ?? null,
      });
    }
  }

  return findings;
}

export function normalizeGitleaksOutput(payload: unknown): NormalizedFinding[] {
  const items = Array.isArray(payload)
    ? (payload as Array<Record<string, unknown>>)
    : [];

  return items.map((item) => {
    const ruleId = String(item.RuleID ?? "secret-leak");
    const file = typeof item.File === "string" ? item.File : null;
    const startLine =
      typeof item.StartLine === "number" ? item.StartLine : null;
    const fingerprintRaw =
      typeof item.Fingerprint === "string" ? item.Fingerprint : null;
    const redactedPreview = redactSecretValue(
      typeof item.Secret === "string" ? item.Secret : undefined,
    );

    return {
      fingerprint: makeFingerprint([
        "gitleaks",
        fingerprintRaw ?? `${ruleId}:${file}:${startLine}`,
      ]),
      title: `Exposed secret (${ruleId})`,
      description: `Potential secret detected by Gitleaks rule "${ruleId}" (${redactedPreview}). Raw secret value is intentionally redacted.`,
      severity: "CRITICAL",
      scanner: "gitleaks",
      category: "secret",
      cveId: null,
      filePath: file,
      lineNumber: startLine,
      packageName: null,
      remediation:
        "Immediately revoke and rotate the exposed credential, purge it from Git history, and store secrets in a secure vault or environment manager.",
      referenceUrl: null,
    };
  });
}

export function normalizeZapOutput(payload: unknown): NormalizedFinding[] {
  const data = payload as {
    site?: Array<{
      alerts?: Array<{
        pluginid?: string;
        alert?: string;
        desc?: string;
        riskcode?: string;
        solution?: string;
        reference?: string;
        instances?: Array<{ uri?: string }>;
      }>;
    }>;
  };

  const sites = Array.isArray(data?.site) ? data.site : [];
  const findings: NormalizedFinding[] = [];

  for (const site of sites) {
    for (const alert of site.alerts ?? []) {
      const riskMap: Record<string, FindingSeverity> = {
        "3": "HIGH",
        "2": "MEDIUM",
        "1": "LOW",
        "0": "INFO",
      };
      const pluginId = String(alert.pluginid ?? alert.alert ?? "zap-alert");
      const uri = alert.instances?.[0]?.uri ?? null;
      findings.push({
        fingerprint: makeFingerprint(["owasp-zap", pluginId, uri]),
        title: alert.alert ?? `OWASP ZAP alert ${pluginId}`,
        description: (alert.desc ?? "").replace(/<[^>]*>/g, "").trim() ||
          `Dynamic scan alert ${pluginId}.`,
        severity: riskMap[String(alert.riskcode ?? "0")] ?? "INFO",
        scanner: "owasp-zap",
        category: "dast",
        cveId: null,
        filePath: uri,
        lineNumber: null,
        packageName: null,
        remediation:
          (alert.solution ?? "").replace(/<[^>]*>/g, "").trim() ||
          "Review the staging endpoint configuration and apply recommended hardening.",
        referenceUrl: null,
      });
    }
  }

  return findings;
}

export function normalizeScannerReport(
  scanner: string,
  scanType: ScanType,
  rawReport: unknown,
): NormalizedFinding[] {
  const normalized = scanner.toLowerCase();
  if (normalized.includes("semgrep") || scanType === "SAST") {
    return normalizeSemgrepOutput(rawReport);
  }
  if (normalized.includes("gitleaks") || scanType === "SECRETS") {
    return normalizeGitleaksOutput(rawReport);
  }
  if (normalized.includes("zap") || scanType === "DAST") {
    return normalizeZapOutput(rawReport);
  }
  return normalizeTrivyOutput(rawReport, scanType);
}
