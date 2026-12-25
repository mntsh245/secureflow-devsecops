import { describe, expect, it } from "vitest";
import {
  buildSimplePdfBuffer,
  formatReportPayload,
} from "../src/services/reports/report.service";
import {
  normalizeGitleaksOutput,
  normalizeSemgrepOutput,
  normalizeTrivyOutput,
  normalizeZapOutput,
  redactSecretValue,
} from "../src/services/security/normalizer.service";
import { evaluateSecurityPolicy } from "../src/services/security/policyGate.service";

describe("Security Scanner Normalization & Redaction", () => {
  it("normalizes Semgrep SAST findings with deterministic fingerprints", () => {
    const sample = {
      results: [
        {
          check_id: "secureflow.node.no-eval",
          path: "src/parser.ts",
          start: { line: 42 },
          extra: {
            message: "Avoid eval()",
            severity: "ERROR",
            metadata: { category: "injection", fix: "Use JSON.parse()" },
          },
        },
      ],
    };

    const a = normalizeSemgrepOutput(sample);
    const b = normalizeSemgrepOutput(sample);
    expect(a).toHaveLength(1);
    expect(a[0].severity).toBe("HIGH");
    expect(a[0].scanner).toBe("semgrep");
    expect(a[0].fingerprint).toBe(b[0].fingerprint);
  });

  it("normalizes Trivy SCA & Container outputs", () => {
    const sample = {
      Results: [
        {
          Target: "package-lock.json",
          Vulnerabilities: [
            {
              VulnerabilityID: "CVE-2026-0001",
              PkgName: "lodash",
              InstalledVersion: "4.17.20",
              FixedVersion: "4.17.21",
              Severity: "CRITICAL",
            },
          ],
        },
      ],
    };

    const findings = normalizeTrivyOutput(sample, "SCA");
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("CRITICAL");
    expect(findings[0].cveId).toBe("CVE-2026-0001");
    expect(findings[0].remediation).toContain("4.17.21");
  });

  it("redacts raw secrets from Gitleaks findings", () => {
    const rawSecret = "ghp_1234567890superSecretTokenValueXYZ";
    const findings = normalizeGitleaksOutput([
      {
        RuleID: "github-pat",
        File: "config.ts",
        StartLine: 10,
        Secret: rawSecret,
      },
    ]);

    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("CRITICAL");
    expect(findings[0].category).toBe("secret");
    expect(findings[0].description).not.toContain(rawSecret);
    expect(redactSecretValue(rawSecret)).toContain("[REDACTED]");
  });

  it("normalizes OWASP ZAP DAST alerts", () => {
    const findings = normalizeZapOutput({
      site: [
        {
          alerts: [
            {
              pluginid: "10021",
              alert: "X-Content-Type-Options Header Missing",
              desc: "<p>Missing header</p>",
              riskcode: "1",
              solution: "<p>Add nosniff</p>",
              instances: [{ uri: "https://staging.example.com/" }],
            },
          ],
        },
      ],
    });

    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("LOW");
    expect(findings[0].scanner).toBe("owasp-zap");
  });
});

describe("Security Policy Gate Evaluation", () => {
  it("blocks on CRITICAL, HIGH, secrets, or failed unit tests", () => {
    const secretBlock = evaluateSecurityPolicy([
      { severity: "CRITICAL", category: "secret" },
    ]);
    expect(secretBlock.passed).toBe(false);
    expect(secretBlock.decision).toBe("BLOCK");

    const testBlock = evaluateSecurityPolicy([], undefined, false);
    expect(testBlock.passed).toBe(false);
    expect(testBlock.reasons[0]).toContain("Unit tests failed");
  });

  it("warns on MEDIUM and passes on LOW/INFO", () => {
    const warn = evaluateSecurityPolicy([{ severity: "MEDIUM" }]);
    expect(warn.passed).toBe(true);
    expect(warn.decision).toBe("WARN");

    const pass = evaluateSecurityPolicy([{ severity: "LOW" }]);
    expect(pass.passed).toBe(true);
    expect(pass.decision).toBe("PASS");
  });
});

describe("Report Formatting (PDF / CSV / JSON)", () => {
  const rows = [
    { title: "SQL Injection, high", severity: "HIGH", status: "OPEN" },
  ];

  it("builds valid PDF, properly escaped CSV, and JSON reports", () => {
    const pdf = buildSimplePdfBuffer("SecureFlow Summary", ["Line 1", "Line 2"]);
    expect(pdf.toString("utf8").startsWith("%PDF-1.4")).toBe(true);
    expect(pdf.toString("utf8")).toContain("%%EOF");

    const csv = formatReportPayload("VULNERABILITY", "CSV", "Vulns", rows);
    expect(csv.body.toString("utf8")).toContain('"SQL Injection, high"');

    const json = formatReportPayload("VULNERABILITY", "JSON", "Vulns", rows);
    const parsed = JSON.parse(json.body.toString("utf8")) as { rows: unknown[] };
    expect(parsed.rows).toHaveLength(1);
  });
});
