# SecureFlow — Project Handoff Overview

Last updated: `2026-12-26`  
Authoritative spec: [`MASTER_PROJECT_SPEC.md`](../MASTER_PROJECT_SPEC.md)

Use this document to resume work seamlessly with Claude or any developer.

---

## 1. Current Completion Status

| Phase | Area | Status | Notes |
| --- | --- | --- | --- |
| Phase 1 | Foundation (monorepo, Vite, Express, Docker PG, Prisma, CI) | **Done** | Initial `init` migration renamed to `20261224190000_init` for chronological replay |
| Phase 2 | UI & Design System (Tailwind v4, dark/light tokens, homepage, shell) | **Done** | Zero-flash theme script, responsive sidebar/drawer, `Ctrl+K` quick jump |
| Phase 3 | Authentication (Argon2id, sessions, HttpOnly cookies, CSRF, verify/reset) | **Done** | Dev email prints links to backend terminal; prod refuses fake delivery |
| Phase 4 | Workspace & Projects (RBAC, onboarding, teams, repos, settings) | **Done** | Cross-workspace `403`, last-`ADMIN` protection, Cards/Table views |
| Phase 5 | Backend APIs (22 Prisma models, OpenAPI 3.1/Swagger, audit logs, notifications) | **Done** | All 4 migrations applied live; 22 app tables verified in PostgreSQL |
| Phase 6 | GitHub Integration (JWT, HMAC webhooks, dedup, dispatch, internal events) | **Done** | Needs real `GITHUB_*` env vars to connect live GitHub App |
| Phase 7 | Security Automation (Semgrep/Trivy/Gitleaks/ZAP normalizers, policy gate, CI workflows) | **Done** | `POST /internal/scan-results` live with secret redaction & dedup |
| Phase 8 | Vulnerability Mgmt & Reports (Scans, Findings, Detail, Risk Accept, PDF/CSV/JSON exports) | **Done** | All sidebar pages live; pure-Node PDF/CSV/JSON generation from real DB |
| Phase 9 | AWS Infrastructure (Dockerfiles, Nginx, IAM OIDC trust, S3 lifecycle, EC2 script) | **Config Done** | Real AWS account/EC2/ECR/S3 provisioning NOT yet executed |
| Phase 10 | Deployment Automation (staging/prod workflows, digest promotion, approve, rollback) | **Done (Code)** | DB approval/rollback live; actual remote EC2 rollout awaits AWS setup |
| Phase 11 | Final Validation & Docs | **Done (Local)** | Unit/API tests pass; live E2E & AWS deploy verification pending env |

---

## 2. Live Database & Audit Findings (Verified 2026-12-26)
- **PostgreSQL (`localhost:5434`):** Up and healthy; all **22 application tables** + `_prisma_migrations` exist and all 4 migrations are clean (`20261224190000_init`, `20261224214756_add_auth_models`, `20261224220843_add_workspace_projects_team_repos`, `20261225184244_add_platform_core_models`).
- **Fixed:** Removed the duplicate broken PowerShell-generated `20261225180500_add_platform_core_models` directory and cleared its failed row from `_prisma_migrations`.
- **Standardized Prisma scripts:** `db:migrate`, `db:migrate:deploy`, and `db:status` in `backend/package.json` now all use `dotenv -e ../.env --` so root `.env` is the single source of truth (you can safely remove `database/prisma/.env` when ready).
- **`npm audit --omit=dev` (5 high, all requiring breaking major upgrades):**
  - `deepmerge-ts` / `effect` via `prisma@6` (`@prisma/config`) — requires breaking `prisma@8.x`
  - `zod@3` — requires breaking `zod@4.x`
  - Do **not** run `npm audit fix --force` blindly; plan dedicated Prisma/Zod major upgrades separately.
- **External credentials to enable live integrations (optional in `.env`):**
  - `GITHUB_APP_ID`, `GITHUB_APP_SLUG`, `GITHUB_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET`, `INTERNAL_INGEST_SECRET`
  - Replace `DevelopmentEmailService` in `backend/src/services/auth/email.service.ts` with SES/SMTP for production email delivery.
  - Wire `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` inside `backend/src/services/reports/report.service.ts` for private S3 archival.

---

## 3. Verified Commands & Test Suites
- `npm run typecheck` — Strict TypeScript clean across `backend/` and `frontend/`
- `npm run build` — Backend `tsc` + Frontend `vite build`
- `npm test`:
  - `backend/tests/health.test.ts` (4)
  - `backend/tests/auth.test.ts` (10 — real Argon2id, CSRF, validation, cookies, logout)
  - `backend/tests/workspace.test.ts` (7 — RBAC, cross-workspace 403, URL validation)
  - `backend/tests/platform-api.test.ts` (6 — OpenAPI, audit logs, notifications, risk acceptance)
  - `backend/tests/github.test.ts` (5 — HMAC-SHA256, status mapping, dedup, internal secret auth)
  - `backend/tests/security-automation.test.ts` (7 — Semgrep/Trivy/Gitleaks/ZAP normalization, secret redaction, policy gate, PDF/CSV/JSON)
  - `frontend/src/test/app.test.tsx` (5 — theme toggle, homepage/FAQ, route protection, live health, error state)

---

## 4. What Remains for Real Production Readiness (Next Steps for Claude)
1. Apply migration `20261225180500_add_platform_core_models` against running PostgreSQL and run real DB integration tests (signup → verify → onboarding → project → scan ingest → finding risk accept → report download → deployment approve/rollback).
2. Add real SMTP/SES provider to `backend/src/services/auth/email.service.ts` for production email verification/reset/invites.
3. Add real AWS S3 upload + short-lived presigned URL download in `backend/src/services/reports/report.service.ts`.
4. Provision real AWS infrastructure (EC2, ECR, S3, IAM OIDC role, CloudWatch) and configure GitHub App + Environments (`staging`, `production`) to test `security-scan.yml`, `deploy-staging.yml` (with OWASP ZAP), and `deploy-production.yml` end-to-end.
5. Run `npm audit` and resolve any production dependency vulnerabilities reported earlier (`8` warnings from initial workspace install).
6. Add Playwright/Cypress E2E browser tests across dark & light modes and mobile viewports.

---

## 5. Key Repository Paths
- Backend entry: `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/routes/index.ts`
- OpenAPI spec: `backend/src/config/openapi.ts` (UI at `/api/v1/docs`)
- Security normalizer & gate: `backend/src/services/security/{normalizer,policyGate}.service.ts`
- GitHub App & webhooks: `backend/src/services/github/{githubApp,webhook}.service.ts`
- Reports & deployments: `backend/src/services/reports/report.service.ts`, `backend/src/services/deployment.service.ts`
- Prisma schema & migrations: `database/prisma/schema.prisma`, `database/prisma/migrations/`
- Frontend routes: `frontend/src/routes/AppRouter.tsx` (all 13 sidebar pages live)
- Scanner configs: `security/{semgrep,trivy,gitleaks,policies}/`
- Workflows: `.github/workflows/{ci,security-scan,deploy-staging,deploy-production}.yml`
- Infra: `infrastructure/{docker,nginx,aws}/`
- Docs: `docs/{architecture,api-documentation,security-policy,deployment-guide,HANDOFF}.md`
