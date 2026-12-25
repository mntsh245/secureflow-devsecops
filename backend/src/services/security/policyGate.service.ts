import type { FindingSeverity } from "@prisma/client";

export interface PolicyThresholds {
  blockCritical: boolean;
  blockHigh: boolean;
  warnMedium: boolean;
  reportLow: boolean;
  blockSecrets: boolean;
  blockFailedTests: boolean;
}

export const DEFAULT_POLICY_THRESHOLDS: PolicyThresholds = {
  blockCritical: true,
  blockHigh: true,
  warnMedium: true,
  reportLow: true,
  blockSecrets: true,
  blockFailedTests: true,
};

export interface PolicyEvaluationResult {
  passed: boolean;
  decision: "PASS" | "WARN" | "BLOCK";
  counts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
    secrets: number;
  };
  reasons: string[];
}

export function evaluateSecurityPolicy(
  findings: Array<{ severity: FindingSeverity; category?: string | null }>,
  policy: PolicyThresholds = DEFAULT_POLICY_THRESHOLDS,
  unitTestsPassed = true,
): PolicyEvaluationResult {
  const counts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
    secrets: 0,
  };

  for (const f of findings) {
    if (f.severity === "CRITICAL") counts.critical += 1;
    else if (f.severity === "HIGH") counts.high += 1;
    else if (f.severity === "MEDIUM") counts.medium += 1;
    else if (f.severity === "LOW") counts.low += 1;
    else counts.info += 1;

    if (f.category === "secret") counts.secrets += 1;
  }

  const blockReasons: string[] = [];
  const warnReasons: string[] = [];

  if (policy.blockFailedTests && !unitTestsPassed) {
    blockReasons.push("Unit tests failed.");
  }
  if (policy.blockSecrets && counts.secrets > 0) {
    blockReasons.push(`Detected ${counts.secrets} exposed secret(s).`);
  }
  if (policy.blockCritical && counts.critical > 0) {
    blockReasons.push(`Detected ${counts.critical} CRITICAL finding(s).`);
  }
  if (policy.blockHigh && counts.high > 0) {
    blockReasons.push(`Detected ${counts.high} HIGH finding(s).`);
  }
  if (policy.warnMedium && counts.medium > 0) {
    warnReasons.push(`Detected ${counts.medium} MEDIUM finding(s).`);
  }

  if (blockReasons.length > 0) {
    return {
      passed: false,
      decision: "BLOCK",
      counts,
      reasons: [...blockReasons, ...warnReasons],
    };
  }

  if (warnReasons.length > 0) {
    return {
      passed: true,
      decision: "WARN",
      counts,
      reasons: warnReasons,
    };
  }

  return {
    passed: true,
    decision: "PASS",
    counts,
    reasons: [],
  };
}
