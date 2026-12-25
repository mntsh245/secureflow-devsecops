# SecureFlow REST API Documentation

Base URL: `/api/v1`

- **Interactive Swagger UI:** `GET /api/v1/docs`
- **Machine-readable OpenAPI 3.1 JSON:** `GET /api/v1/openapi.json`

## Security Requirements

- **Authentication:** `HttpOnly`, `SameSite=Lax` cookie (`sf_session`, `Secure` in production) backed by SHA-256 hashed server-side sessions in PostgreSQL.
- **CSRF Protection:** All state-changing cookie-backed requests (`POST`, `PATCH`, `PUT`, `DELETE`) require header `X-CSRF-Token` matching cookie `sf_csrf`. Fetch a fresh token via `GET /api/v1/auth/csrf`.
- **Workspace Isolation:** Workspace-scoped routes require header `X-Workspace-Id` (UUID) and enforce membership + role (`ADMIN`, `DEVELOPER`, `VIEWER`) in PostgreSQL on every request.

## Implementation Status by Domain

| Domain | Base Path | Status |
| --- | --- | --- |
| Health | `/health` | Live (Phase 1) |
| Authentication | `/auth/*` | Live (Phase 3) |
| Users & Sessions | `/users/me*` | Live (Phase 3) |
| Workspaces & Summary | `/workspaces*` | Live (Phase 4) |
| Projects | `/projects*` | Live (Phase 4) |
| Repositories | `/repositories*` | Live (Phase 4 manual; Phase 6 GitHub App sync) |
| Team & Invitations | `/team*` | Live (Phase 4) |
| Integrations | `/integrations` | Read API live (Phase 5); OAuth/webhooks in Phase 6 |
| Pipelines | `/pipelines*` | Read API live (Phase 5); dispatch returns `501` until Phase 6 |
| Security Scans | `/scans*` | Read API live (Phase 5); dispatch returns `501` until Phase 7 |
| Findings / Vulnerabilities | `/findings*` | Read, status update, & risk acceptance API live (Phase 5); ingestion in Phases 7–8 |
| Deployments | `/deployments*` | Read API live (Phase 5); dispatch/approve/rollback return `501` until Phases 9–10 |
| Reports | `/reports*` | Read API live (Phase 5); generate/S3 presigned download return `501` until Phases 8–9 |
| Audit Logs | `/audit-logs` | Live, append-only, `ADMIN` only (Phase 5) |
| Notifications | `/notifications*` | Live, user-scoped (Phase 5) |
