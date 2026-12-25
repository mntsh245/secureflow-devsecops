# SecureFlow Architecture

SecureFlow is structured as a **modular monolith** monorepo (`npm workspaces`) separating the React SPA, Express REST API, PostgreSQL/Prisma data layer, off-server GitHub Actions security scanners, and AWS deployment infrastructure.

```text
Browser (React 19 + Vite + Tailwind v4 + TanStack Query)
   │  HttpOnly session cookie + Double-submit CSRF + X-Workspace-Id
   ▼
Express 4 REST API (/api/v1) ─── OpenAPI 3.1 / Swagger UI (/api/v1/docs)
   │  Prisma ORM (UUIDs, migrations, strict workspace scoping)
   ▼
PostgreSQL 16 (22 models, 14 enums)

External / Off-Server:
- GitHub App ──► HMAC-SHA256 webhook (/api/v1/integrations/github/webhook)
- GitHub Actions ──► Semgrep, Trivy, Gitleaks, OWASP ZAP
                     └──► POST /api/v1/internal/{pipeline-events,scan-results}
                          (protected by X-SecureFlow-Internal-Secret)
- AWS (OIDC) ──► ECR immutable sha256 digests ──► EC2 + health check + rollback
             └──► Private S3 report storage & CloudWatch logs
```

## Key Security Boundaries
1. **Authentication:** Argon2id password hashing + SHA-256 hashed server-side sessions in PostgreSQL (`HttpOnly`, `SameSite=Lax`, `Secure` in production).
2. **CSRF:** Double-submit cookie (`sf_csrf`) verified with `crypto.timingSafeEqual` against `X-CSRF-Token`.
3. **Authorization:** Every workspace-scoped route checks `WorkspaceMember` and `WorkspaceRole` (`ADMIN`, `DEVELOPER`, `VIEWER`) in PostgreSQL.
4. **Webhooks & Ingestion:** Raw request body HMAC-SHA256 verification + `WebhookEvent.deliveryId` deduplication; internal CI callbacks require `INTERNAL_INGEST_SECRET`.
5. **Secret Safety:** Gitleaks findings redact raw secret values before database storage. No secrets are returned to browser clients.
