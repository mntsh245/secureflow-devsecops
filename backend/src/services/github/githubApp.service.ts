import crypto from "node:crypto";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { timingSafeEqualString } from "../../utils/crypto";

export interface GitHubAppPublicStatus {
  configured: boolean;
  webhookConfigured: boolean;
  appSlug: string | null;
}

export function getGitHubAppPublicStatus(): GitHubAppPublicStatus {
  return {
    configured: Boolean(
      env.GITHUB_APP_ID && env.GITHUB_APP_SLUG && env.GITHUB_PRIVATE_KEY,
    ),
    webhookConfigured: Boolean(env.GITHUB_WEBHOOK_SECRET),
    appSlug: env.GITHUB_APP_SLUG ?? null,
  };
}

function getNormalizedPrivateKey(): string {
  const raw = env.GITHUB_PRIVATE_KEY;
  if (!raw || !env.GITHUB_APP_ID) {
    throw new AppError(
      "GitHub App credentials (GITHUB_APP_ID, GITHUB_APP_SLUG, GITHUB_PRIVATE_KEY) are not configured on the server.",
      503,
      "INTEGRATION_NOT_CONFIGURED",
    );
  }
  return raw.replace(/\\n/g, "\n");
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

/**
 * Signs a short-lived RS256 JWT identifying the SecureFlow GitHub App.
 */
export function signGitHubAppJwt(): string {
  const privateKey = getNormalizedPrivateKey();
  const appId = env.GITHUB_APP_ID!;
  const nowSec = Math.floor(Date.now() / 1000);

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iat: nowSec - 60,
      exp: nowSec + 9 * 60,
      iss: appId,
    }),
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));

  return `${signingInput}.${signature}`;
}

export function verifyGitHubWebhookSignature(
  rawBody: Buffer | undefined,
  signatureHeader: string | undefined,
  secret = env.GITHUB_WEBHOOK_SECRET,
): boolean {
  if (!secret || !rawBody || !signatureHeader) {
    return false;
  }
  if (!signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const expectedDigest = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  const expected = `sha256=${expectedDigest}`;
  return timingSafeEqualString(signatureHeader, expected);
}

function getStateSigningSecret(): string {
  const secret = env.SESSION_SECRET ?? env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    throw new AppError(
      "Server signing secret (SESSION_SECRET) is required for GitHub App install state.",
      503,
      "INTEGRATION_NOT_CONFIGURED",
    );
  }
  return secret;
}

export function createSignedInstallState(workspaceId: string): string {
  const secret = getStateSigningSecret();
  const payload = base64UrlEncode(
    JSON.stringify({ workspaceId, ts: Date.now() }),
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySignedInstallState(
  state: string,
  maxAgeMs = 15 * 60 * 1000,
): { workspaceId: string } {
  const secret = getStateSigningSecret();
  const parts = state.split(".");
  if (parts.length !== 2) {
    throw new AppError("Invalid GitHub install state", 400, "INVALID_STATE");
  }

  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  if (!timingSafeEqualString(signature, expectedSig)) {
    throw new AppError(
      "GitHub install state signature mismatch",
      403,
      "INVALID_STATE",
    );
  }

  const decoded = JSON.parse(
    Buffer.from(payload, "base64url").toString("utf8"),
  ) as { workspaceId?: string; ts?: number };

  if (
    !decoded.workspaceId ||
    typeof decoded.ts !== "number" ||
    Date.now() - decoded.ts > maxAgeMs
  ) {
    throw new AppError(
      "GitHub install state has expired",
      400,
      "INVALID_STATE",
    );
  }

  return { workspaceId: decoded.workspaceId };
}

export function buildGitHubInstallUrl(workspaceId: string): string {
  if (!env.GITHUB_APP_SLUG || !env.GITHUB_APP_ID || !env.GITHUB_PRIVATE_KEY) {
    throw new AppError(
      "GitHub App credentials are not configured on the server.",
      503,
      "INTEGRATION_NOT_CONFIGURED",
    );
  }
  const state = createSignedInstallState(workspaceId);
  return `https://github.com/apps/${encodeURIComponent(env.GITHUB_APP_SLUG)}/installations/new?state=${encodeURIComponent(state)}`;
}

async function githubFetch<T>(
  url: string,
  token: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new AppError(
      `GitHub API request failed (HTTP ${response.status})${body ? `: ${body.slice(0, 200)}` : ""}`,
      502,
      "GITHUB_API_ERROR",
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function getInstallationAccessToken(
  installationId: bigint,
): Promise<string> {
  const jwt = signGitHubAppJwt();
  const data = await githubFetch<{ token: string }>(
    `https://api.github.com/app/installations/${installationId.toString()}/access_tokens`,
    jwt,
    { method: "POST" },
  );
  return data.token;
}

export async function getInstallationMetadata(installationId: bigint) {
  const jwt = signGitHubAppJwt();
  return githubFetch<{
    id: number;
    account: { login: string; type: string };
  }>(
    `https://api.github.com/app/installations/${installationId.toString()}`,
    jwt,
  );
}

export interface GitHubRepoItem {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  visibility?: string;
  default_branch: string;
  html_url: string;
  owner: { login: string };
}

export async function listInstallationRepositories(
  installationId: bigint,
): Promise<GitHubRepoItem[]> {
  const token = await getInstallationAccessToken(installationId);
  const data = await githubFetch<{ repositories: GitHubRepoItem[] }>(
    "https://api.github.com/installation/repositories?per_page=100",
    token,
  );
  return data.repositories ?? [];
}

export async function dispatchGitHubWorkflow(params: {
  installationId: bigint;
  owner: string;
  repo: string;
  workflowId: string;
  ref: string;
  inputs?: Record<string, string>;
}): Promise<void> {
  const token = await getInstallationAccessToken(params.installationId);
  await githubFetch<void>(
    `https://api.github.com/repos/${encodeURIComponent(params.owner)}/${encodeURIComponent(params.repo)}/actions/workflows/${encodeURIComponent(params.workflowId)}/dispatches`,
    token,
    {
      method: "POST",
      body: JSON.stringify({
        ref: params.ref,
        ...(params.inputs ? { inputs: params.inputs } : {}),
      }),
    },
  );
}
