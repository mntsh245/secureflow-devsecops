# SecureFlow Security Policy

Default workspace policy (`security/policies/default-policy.json`):

| Condition | Default Action |
| --- | --- |
| Exposed secret (Gitleaks) | **BLOCK** |
| Failed unit tests | **BLOCK** |
| `CRITICAL` vulnerability | **BLOCK** |
| `HIGH` vulnerability | **BLOCK** |
| `MEDIUM` vulnerability | **WARN** |
| `LOW` / `INFO` finding | **REPORT** |

## Enforcement & Risk Acceptance
- CI/CD gates execute inside GitHub Actions (`.github/workflows/security-scan.yml`) and cannot be bypassed from the dashboard UI.
- Workspaces can customize thresholds in `/app/settings` (persisted in PostgreSQL `security_policies`).
- Temporary risk acceptance requires workspace **`ADMIN`** role, a mandatory justification (15+ characters), and a future expiration timestamp. Every risk acceptance and status transition is recorded in `finding_status_history` and append-only `audit_logs`.
