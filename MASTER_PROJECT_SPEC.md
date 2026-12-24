# SECUREFLOW — MASTER PROJECT SPECIFICATION

- **Product:** SecureFlow
- **Product Category:** DevSecOps Management SaaS Platform
- **Project Level:** Intermediate – Industry Ready
- **Architecture:** Full-stack application + DevSecOps
- **Cloud Provider:** AWS
- **UI:** Professional SaaS with Dark and Light modes
- **Development Environment:** Windows 11 + Antigravity
- **Specification Version:** 1.0

---

## 1. PRODUCT VISION

SecureFlow is a full-stack DevSecOps management platform that integrates security into the software development lifecycle.

The platform enables developers and teams to:
- Connect GitHub repositories.
- Manage software projects.
- Automate CI/CD pipelines.
- Perform source code security analysis.
- Detect vulnerable dependencies.
- Detect exposed credentials and secrets.
- Scan Docker images.
- Perform dynamic application security testing.
- Track and manage vulnerabilities.
- Enforce security policies.
- Manage cloud deployments.
- Generate security reports.
- Monitor pipeline and deployment activity.

The objective is to provide a centralized interface for managing and monitoring software security automation.

SecureFlow must be a functional application, not a static dashboard or UI-only demonstration.

---

## 2. PRODUCT ARCHITECTURE

The platform consists of four main components.

### A. Frontend
A responsive web application where users interact with SecureFlow.

Technology:
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query
- Reusable component architecture

### B. Backend
A REST API responsible for authentication, business logic, project management, GitHub integrations, pipeline management, vulnerability records, reports and notifications.

Technology:
- Node.js
- Express.js
- TypeScript
- Prisma ORM
- Zod
- PostgreSQL

### C. DevSecOps automation
Responsible for actual security scanning and pipeline execution.

Technology:
- GitHub Actions
- Docker
- Semgrep
- Trivy
- Gitleaks
- OWASP ZAP

### D. AWS infrastructure
Responsible for application hosting, image storage, report storage and monitoring.

Services:
- AWS EC2
- AWS ECR
- AWS S3
- AWS IAM
- AWS CloudWatch
- GitHub Actions OIDC integration

Use a modular monolith for the application backend. Do not introduce microservices or Kubernetes in the initial implementation.

---

## 3. USER ROLES

Implement three workspace roles.

### ADMIN
- Manage workspace.
- Create and manage projects.
- Connect repositories.
- Manage integrations.
- Invite and remove members.
- Configure security policies.
- Trigger scans.
- Manage deployments.
- Approve production releases.
- View audit logs.

### DEVELOPER
- View authorized projects.
- Connect permitted repositories.
- View and trigger pipelines.
- View security findings.
- Update vulnerability status.
- View reports.
- Access deployment information according to permissions.

### VIEWER
- Read-only access.
- View projects.
- View pipelines.
- View security results.
- View reports and deployments.

Enforce permissions on the backend, not just through frontend visibility.

---

## 4. COMPLETE PAGE STRUCTURE

### 4.1 Public pages

**Homepage:** `/`
Sections:
- Navigation bar.
- Hero section.
- Product introduction.
- Security challenges.
- Platform features.
- DevSecOps workflow.
- Security tools and integrations.
- Dashboard preview.
- Benefits.
- Frequently asked questions.
- Footer.

Navigation:
- Logo.
- Features.
- How It Works.
- About.
- Documentation.
- Login.
- Sign Up.

Hero headline: "Build Secure. Deploy Confidently."
Subtitle: "Automate security testing across your entire software development lifecycle."
Primary CTA: Get Started.
Secondary CTA: Explore Features.

**Login:** `/login`
Fields:
- Email.
- Password.
- Remember me.
- Forgot password.
- Login.
- Optional GitHub authentication.

**Signup:** `/signup`
Fields:
- Full name.
- Email.
- Password.
- Confirm password.
- Accept terms.
- Include email verification.

**Forgot Password:** `/forgot-password`
Implement secure password recovery with time-limited tokens.

**Email Verification:** `/verify-email`
Verify account ownership before allowing full platform access.

### 4.2 Onboarding
**Route:** `/onboarding`
Implement a guided onboarding wizard.
- Step 1: Create workspace.
- Step 2: Connect GitHub App.
- Step 3: Select repositories.
- Step 4: Complete setup.

Do not force GitHub integration during signup. Users can connect it later.

### 4.3 Authenticated application
All application routes must use a common authenticated layout.

Persistent sidebar:
- Workspace
  - Overview
  - Projects
  - Repositories
- DevSecOps
  - Pipelines
  - Vulnerabilities
  - Security Scans
  - Deployments
  - Reports
- Administration
  - Team Members
  - Integrations
  - Audit Logs
  - Settings
- Account
  - Profile

Top navigation:
- Workspace selector.
- Project selector.
- Global search.
- Notifications.
- Help.
- Theme toggle.
- User profile menu.

### 4.4 Overview dashboard
**Route:** `/app/overview`
Display:
- Total projects.
- Total pipeline runs.
- Open vulnerabilities.
- Critical vulnerabilities.
- Successful deployments.
- Pipeline success rate.
- Vulnerability severity distribution.
- Pipeline activity graph.
- Recent activities.
- Recent projects.
- Latest security scans.

All metrics must come from real backend data.
Use appropriate empty states when there is no data.
Do not insert fake metrics into production dashboard components.

### 4.5 Projects
**Route:** `/app/projects`
Features:
- Create project.
- Edit project.
- Archive project.
- Delete project with confirmation.
- Search.
- Filter.
- Project cards and table views.

Project fields:
- Name.
- Description.
- Workspace ID.
- Repository ID.
- Environment.
- Default branch.
- Creation date.
- Status.

**Project details:** `/app/projects/:id`
Tabs:
- Overview.
- Repository.
- Pipelines.
- Security.
- Deployments.
- Settings.

### 4.6 Repositories
**Route:** `/app/repositories`
Features:
- Connect GitHub App.
- Select repositories.
- List connected repositories.
- Display owner and repository name.
- Display visibility.
- Display default branch.
- Display latest commit.
- Display latest scan.
- Disconnect repository.

Repository access must be limited to explicitly installed and authorized repositories.

### 4.7 Pipelines
**Route:** `/app/pipelines`
Display:
- Pipeline name.
- Project.
- Branch.
- Commit.
- Trigger type.
- Execution status.
- Start time.
- Duration.

**Pipeline details:** `/app/pipelines/:id`
Display:
- Execution summary.
- Workflow logs.
- Pipeline stages.
- Security results.
- Artifacts.
- Deployment result.

Pipeline stages:
- Source checkout.
- Build.
- Unit tests.
- SAST.
- Dependency scanning.
- Secret scanning.
- Docker build.
- Container scanning.
- Security gate.
- Staging deployment.
- DAST.
- Production approval.
- Production deployment.
- Health check.

Not every stage needs to execute in every workflow. Implement separate workflow jobs and dependencies where appropriate.

### 4.8 Vulnerabilities
**Route:** `/app/vulnerabilities`
Display:
- Vulnerability title.
- Severity.
- Scanner.
- Project.
- Affected file or package.
- Detection date.
- Status.

Severity: Critical, High, Medium, Low, Informational.
Statuses: Open, In Progress, Resolved, Accepted Risk.
Filters: Project, Severity, Scanner, Status, Date, Vulnerability category.

**Finding details:** `/app/vulnerabilities/:id`
Include:
- Description.
- CVE identifier when applicable.
- File path.
- Line number.
- Affected dependency.
- Remediation recommendation.
- Scanner reference.
- Detection date.
- Status history.

Support risk acceptance with mandatory justification, authorized role and expiration date.

### 4.9 Security Scans
**Route:** `/app/scans`
Implement five scanning categories:
- SAST — Semgrep: Static source-code analysis.
- SCA — Trivy: Dependency vulnerability detection.
- Secret scanning — Gitleaks: Detect committed credentials and secrets.
- Container scanning — Trivy: Analyze Docker image vulnerabilities.
- DAST — OWASP ZAP: Test an authorized running application.

Features:
- Run scan.
- Automatic scan status.
- Scan history.
- Scan type.
- Scan duration.
- Findings.
- Downloadable reports.

DAST must target a controlled staging application.

### 4.10 Deployments
**Route:** `/app/deployments`
Display:
- Project.
- Environment.
- Image tag and digest.
- Deployment status.
- Deployment time.
- EC2 target.
- Health-check result.

Environments: Development, Staging, Production.

Deployment functionality:
- Staging deployment.
- Production approval.
- Production deployment.
- Health checks.
- Deployment history.
- Rollback to a previously approved image.

Use the same approved immutable image digest for promotion between environments.

### 4.11 Reports
**Route:** `/app/reports`
Report types:
- Security summary.
- Vulnerability report.
- Pipeline report.
- Deployment report.
- Project security report.
- Monthly trend report.

Export formats: PDF, CSV, JSON.
Store raw reports in private S3 storage.
Use authorized, short-lived presigned URLs for report downloads.

### 4.12 Team Members
**Route:** `/app/team`
Features:
- Invite users.
- Assign workspace roles.
- View members.
- Change permissions.
- Remove members.
- View invitation status.

### 4.13 Integrations
**Route:** `/app/integrations`
Integration cards: GitHub, AWS, Semgrep, Trivy, Gitleaks, OWASP ZAP.
Display:
- Integration name.
- Description.
- Connection status.
- Configuration.
- Last synchronization.
- Disconnect action.

Do not expose secrets in the frontend.

### 4.14 Audit Logs
**Route:** `/app/audit-logs`
Record:
- Authentication events.
- Project creation.
- Repository connections.
- Pipeline execution.
- Scan execution.
- Security policy changes.
- Role changes.
- Deployment approvals.
- Integration changes.

Ordinary users must not be able to modify audit records.

### 4.15 Settings
**Route:** `/app/settings`
Sections:
- Workspace details.
- Members.
- Security policies.
- Notification preferences.
- Integration settings.
- Workspace deletion.

### 4.16 Profile
**Route:** `/app/profile`
Fields:
- Name.
- Email.
- Profile picture.
- Change password.
- Active sessions.
- Logout from all sessions.

---

## 5. FRONTEND DESIGN SYSTEM

The design must resemble a professional enterprise developer platform.

Reference design direction:
- Clean developer-oriented interface.
- Clear information hierarchy.
- Consistent spacing.
- Professional typography.
- Restrained use of colors.
- Well-designed data tables.
- Readable charts.
- Consistent cards.
- Minimal unnecessary animations.

### Theme system
Implement BOTH dark and light modes.

Dark mode:
- Deep navy backgrounds.
- Slightly lighter sidebar and cards.
- Muted borders.
- White primary text.
- Blue and purple accent colors.

Light mode:
- White and light-gray backgrounds.
- Dark navy text.
- Subtle borders.
- Blue and indigo accents.

Suggested design tokens:
- Primary: `#4338CA`
- Secondary: `#6366F1`
- Accent: `#7C3AED`
- Success: `#16A34A`
- Warning: `#D97706`
- Danger: `#DC2626`
- Dark background: `#0B1020`
- Light background: `#F8FAFC`

Use CSS variables and semantic tokens. Do not hardcode colors throughout individual components.

Theme requirements:
- Theme toggle in application navigation.
- Persist selected theme.
- Support system preference.
- Avoid flashes of the wrong theme during page load.
- Maintain accessible contrast.

### Responsive requirements
Support Desktop, Laptop, Tablet, Mobile.
Desktop: persistent sidebar.
Mobile: collapsible navigation drawer.
Tables should support responsive layouts.

Every page must have:
- Loading state.
- Error state.
- Empty state.
- Success feedback.
- Form validation.

---

## 6. AUTHENTICATION AND SECURITY

Use:
- Argon2id password hashing.
- Secure server-side session management.
- HttpOnly cookies.
- Secure cookies in production.
- SameSite cookie policy.
- CSRF protection for cookie-authenticated state-changing requests.
- Rate limiting.
- Email verification.
- Password recovery.
- Session revocation.
- Input validation using Zod.

Never:
- Store plain-text passwords.
- Put secrets in frontend code.
- Commit `.env` files.
- Store GitHub passwords.
- Expose AWS credentials.
- Trust frontend role checks.
- Allow unauthorized cross-workspace access.

Use parameterized database access through Prisma.
Validate all API requests.
Use security headers, appropriate CORS restrictions and request-size limits.

---

## 7. DATABASE ARCHITECTURE

Database: PostgreSQL.
ORM: Prisma.

Core models:
- User
- Session
- EmailVerificationToken
- PasswordResetToken
- Workspace
- WorkspaceMember
- Invitation
- Project
- Integration
- GitHubInstallation
- Repository
- Pipeline
- PipelineStage
- Scan
- Finding
- FindingStatusHistory
- SecurityPolicy
- Deployment
- Report
- Notification
- AuditLog
- WebhookEvent

Important relationships:
- User: Has multiple sessions; can belong to multiple workspaces.
- Workspace: Has multiple members; has multiple projects; owns integrations; has security policies.
- Project: Belongs to one workspace; can have a repository; has multiple pipelines, scans, findings, and deployments.
- Pipeline: Belongs to a project; has multiple stages; can have associated scans.
- Scan: Belongs to a project; contains multiple findings.
- Finding: Belongs to a scan and project; has status history.
- Deployment: Belongs to a project; references an approved image digest.

All workspace-owned entities must be protected through workspace-level authorization.
Use UUID primary keys, timestamps, foreign keys and appropriate indexes.
Use database migrations for schema changes.
Do not use arbitrary raw SQL where Prisma provides an appropriate safe operation.

---

## 8. BACKEND API CONTRACTS

Base prefix: `/api/v1`

**Authentication**
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh`
- `POST /auth/verify-email`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /users/me`

**Workspaces**
- `GET /workspaces`
- `POST /workspaces`
- `GET /workspaces/:id`
- `PATCH /workspaces/:id`
- `DELETE /workspaces/:id`

**Projects**
- `GET /projects`
- `POST /projects`
- `GET /projects/:id`
- `PATCH /projects/:id`
- `DELETE /projects/:id`

**Repositories**
- `GET /repositories`
- `POST /repositories`
- `GET /repositories/:id`
- `DELETE /repositories/:id`

**GitHub integrations**
- `GET /integrations`
- `POST /integrations/github/install`
- `GET /integrations/github/callback`
- `POST /integrations/github/webhook`
- `DELETE /integrations/github/:id`

**Pipelines**
- `GET /pipelines`
- `GET /pipelines/:id`
- `POST /pipelines/dispatch`
- `GET /pipelines/:id/logs`

**Scans**
- `GET /scans`
- `GET /scans/:id`
- `POST /scans/dispatch`
- `GET /scans/:id/findings`

**Vulnerabilities**
- `GET /findings`
- `GET /findings/:id`
- `PATCH /findings/:id/status`
- `POST /findings/:id/accept-risk`

**Deployments**
- `GET /deployments`
- `GET /deployments/:id`
- `POST /deployments/dispatch`
- `POST /deployments/:id/approve`
- `POST /deployments/:id/rollback`

**Reports**
- `GET /reports`
- `GET /reports/:id`
- `POST /reports/generate`
- `GET /reports/:id/download`

**Team**
- `GET /team`
- `POST /team/invitations`
- `PATCH /team/members/:id`
- `DELETE /team/members/:id`

**Audit logs**
- `GET /audit-logs`

**Notifications**
- `GET /notifications`
- `PATCH /notifications/:id/read`

**Internal ingestion**
- `POST /internal/pipeline-events`
- `POST /internal/scan-results`

Protect internal ingestion using dedicated authentication, short-lived credentials and appropriate workflow identity verification.

All endpoints must:
- Validate request parameters.
- Authenticate users where required.
- Enforce workspace authorization.
- Return consistent JSON responses.
- Use appropriate HTTP status codes.
- Handle errors centrally.
- Document schemas in OpenAPI.

These endpoints define the intended API contract. Adjust implementation details only when necessary and document any changes.

---

## 9. EXTERNAL INTEGRATIONS

- **GitHub App:** Use GitHub App installation authentication with least-privilege permissions. Implement repository selection, metadata retrieval, workflow dispatch, webhook verification, workflow status synchronization, and installation management. Never store GitHub passwords or expose private keys in the browser.
- **GitHub Actions:** Workflows for CI, security scanning, Docker build, container scanning, staging deployment, DAST, and production deployment. Use pinned action versions or verified commit SHAs.
- **Semgrep:** Generate SAST results.
- **Trivy:** Generate dependency, container, and IaC scan results.
- **Gitleaks:** Detect exposed secrets. Never print actual secrets in logs or dashboard responses.
- **OWASP ZAP:** Perform authorized DAST against staging.
- **AWS:** EC2 for hosting, ECR for Docker images, S3 for reports, IAM for permissions, OIDC for GitHub Actions authentication, CloudWatch for logs and monitoring. Avoid permanent AWS access keys in GitHub secrets; use short-lived OIDC credentials.

---

## 10. DEVSECOPS AUTOMATION ARCHITECTURE

Main workflow:
1. Developer pushes code to GitHub.
2. GitHub Actions starts.
3. Source code is checked out.
4. Application dependencies are installed.
5. Unit tests execute.
6. Semgrep performs SAST.
7. Trivy performs dependency scanning.
8. Gitleaks performs secret scanning.
9. Docker image is built.
10. Trivy scans the image.
11. Security policy is evaluated.
12. Pipeline is blocked if configured blocking conditions are met.
13. Approved image is pushed to ECR.
14. Staging environment is deployed.
15. OWASP ZAP performs DAST.
16. Security gate evaluates DAST results.
17. Authorized user approves production release.
18. Approved image digest is deployed to production.
19. Health checks execute.
20. Failure triggers rollback to the previous approved image.
21. Results are reported to SecureFlow.

Implement each workflow as an independent, maintainable GitHub Actions workflow where appropriate. Use reusable workflow components where they reduce duplication.

### Security policy
Default policy:
- Critical: Block.
- High: Block.
- Medium: Warn.
- Low: Report.
- Exposed secrets: Block.
- Failed unit tests: Block.

The security gate must execute in the CI/CD environment. The dashboard must not be capable of bypassing the real deployment gate. Allow documented, audited risk acceptance through an authorized process.

---

## 11. REPORT PROCESSING

Scanner reports should be retained in their original format (SARIF, JSON, scanner-native reports).

Create a normalization service that converts scanner-specific output into a common finding model storing:
- Scanner type.
- Project ID.
- Scan ID.
- Severity.
- Finding identifier.
- File path or package.
- CVE identifier where applicable.
- Description.
- Remediation.
- Source report reference.

Avoid duplicate findings when the same issue appears in repeated scans using stable scanner identifiers and fingerprints where available.
Raw reports must be stored in private S3 buckets.

---

## 12. EVENT AND WEBHOOK PROCESSING

GitHub webhook processing must include:
- HMAC signature verification.
- Event type validation.
- Delivery ID tracking.
- Duplicate-event prevention.
- Retry-safe processing.
- Event audit logging.

Do not trust webhook payloads without verification. Pipeline status should be derived from verified workflow events. Scan-result ingestion must have independent authorization and validation. Do not expose internal ingestion endpoints to ordinary browser users.

---

## 13. APPLICATION ARCHITECTURE

Use a modular monolith.
- Frontend communicates with backend over REST APIs.
- Backend communicates with PostgreSQL through Prisma.
- GitHub App communicates with GitHub APIs.
- GitHub Actions runs scanner jobs.
- Scanner outputs are normalized.
- Reports are stored in S3.
- Backend stores scan metadata and findings.
- Frontend retrieves data from backend.
- AWS ECR stores approved container images.
- EC2 hosts the application.
- CloudWatch collects infrastructure and application logs.

Keep scanner execution separate from the main application server. Never execute arbitrary user-supplied shell commands on the backend.

---

## 14. GITHUB REPOSITORY STRUCTURE

```text
secureflow-devsecops/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── ui/
│       │   ├── layout/
│       │   ├── dashboard/
│       │   └── charts/
│       ├── pages/
│       │   ├── public/
│       │   ├── auth/
│       │   ├── onboarding/
│       │   ├── overview/
│       │   ├── projects/
│       │   ├── repositories/
│       │   ├── pipelines/
│       │   ├── vulnerabilities/
│       │   ├── scans/
│       │   ├── deployments/
│       │   ├── reports/
│       │   ├── team/
│       │   ├── integrations/
│       │   └── settings/
│       ├── services/
│       ├── hooks/
│       ├── context/
│       ├── routes/
│       └── types/
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── routes/
│       ├── middleware/
│       ├── services/
│       │   ├── auth/
│       │   ├── github/
│       │   ├── pipeline/
│       │   ├── security/
│       │   ├── reports/
│       │   └── notifications/
│       ├── validators/
│       └── utils/
├── database/
│   └── prisma/
│       ├── schema.prisma
│       └── migrations/
├── security/
│   ├── semgrep/
│   ├── trivy/
│   ├── gitleaks/
│   ├── zap/
│   └── policies/
├── infrastructure/
│   ├── docker/
│   ├── aws/
│   └── nginx/
├── .github/
│   └── workflows/
├── docs/
│   ├── architecture.md
│   ├── api-documentation.md
│   ├── security-policy.md
│   └── deployment-guide.md
├── .env.example
├── .gitignore
├── README.md
├── MASTER_PROJECT_SPEC.md
└── docker-compose.yml
```

Create folders progressively as their implementation phases begin. Do not create dozens of empty placeholder files.

---

## 15. TESTING STRATEGY

- Frontend: Vitest, React Testing Library.
- Backend: Vitest or Jest, Supertest.
- Integration: PostgreSQL integration tests, GitHub webhook tests, Authentication and authorization tests.
- Security: Semgrep, Trivy, Gitleaks, OWASP ZAP.

Test important scenarios:
- Successful signup.
- Duplicate email.
- Invalid login.
- Password reset.
- Unauthorized access.
- Cross-workspace access prevention.
- Repository authorization.
- Pipeline failure.
- Vulnerability detection.
- Security gate rejection.
- Deployment success.
- Deployment rollback.

---

## 16. DOCUMENTATION

Maintain:
- README.md.
- MASTER_PROJECT_SPEC.md.
- Architecture documentation.
- Database documentation.
- API documentation.
- Security policy documentation.
- Environment setup guide.
- Deployment guide.
- Testing guide.

Document all architectural decisions and important changes.

---

## 17. DEVELOPMENT PHASES

Follow these phases in order.

1. **Phase 1 – Foundation:** Development environment verification, Git initialization, monorepo foundation, React frontend initialization, Express backend initialization, PostgreSQL Docker Compose, Prisma setup, health-check API, initial CI workflow, README and environment templates.
2. **Phase 2 – UI and design system:** Design tokens, dark/light theme, public homepage, navigation, reusable components, application shell, responsive layout.
3. **Phase 3 – Authentication:** Signup, login, email verification, password reset, session management, authorization middleware.
4. **Phase 4 – Workspace and projects:** Onboarding, workspace management, team members, projects, repository management.
5. **Phase 5 – Backend APIs:** Complete API contracts, validation, database models, Swagger, integration tests.
6. **Phase 6 – GitHub integration:** GitHub App, repository authorization, webhooks, workflow dispatch, pipeline synchronization.
7. **Phase 7 – Security automation:** Semgrep, Trivy, Gitleaks, Docker scanning, security gates.
8. **Phase 8 – Vulnerability management:** Findings, severity classification, remediation status, risk acceptance, security reports.
9. **Phase 9 – AWS infrastructure:** Docker, ECR, EC2, S3, IAM, OIDC, CloudWatch.
10. **Phase 10 – Deployment automation:** Staging, OWASP ZAP, production approval, production deployment, health checks, rollback.
11. **Phase 11 – Final validation:** End-to-end tests, security tests, research evaluation, documentation, demonstration.

---

## 18. NON-NEGOTIABLE DEVELOPMENT RULES

1. Read this specification before implementing any feature.
2. Follow the specified technology stack.
3. Do not change the overall architecture without explaining the reason.
4. Never implement all phases in one operation.
5. Implement only the currently authorized phase.
6. Do not build fake integrations.
7. Do not use hardcoded dashboard metrics as actual production data.
8. Do not leave buttons without functionality.
9. Do not use localStorage as the primary authentication mechanism.
10. Do not expose API keys or credentials.
11. Do not commit environment files.
12. Do not weaken security to make a demo work.
13. Use reusable components and maintainable code.
14. Use strict TypeScript.
15. Use meaningful file and variable names.
16. Add error handling.
17. Add validation.
18. Write tests for important logic.
19. Keep README and documentation updated.
20. Test every phase before moving to the next.
21. Never overwrite existing files without inspecting them.
22. Do not install unnecessary dependencies.
23. Never claim an integration is complete without testing it.
24. Never claim AWS deployment is successful without verifying the deployed application.
25. At the end of every phase, provide a summary of created files, commands executed, tests performed, outstanding issues and next steps.

---

## 19. ACCEPTANCE CRITERIA

The final product is complete only when:
- Users can register and log in securely.
- Workspaces and roles function correctly.
- Projects and repositories can be managed.
- GitHub integration works with real repositories.
- CI/CD workflows execute.
- Security scanners execute.
- Findings are stored and displayed correctly.
- Security gates block unauthorized releases.
- Reports are generated and accessible.
- AWS deployment works.
- Staging DAST testing works.
- Production deployment requires approval.
- Health checks and rollback work.
- Dark and light themes work throughout.
- APIs are documented.
- Automated tests pass.
- Security and access controls are tested.
- The complete product is documented.

---

## FINAL INSTRUCTION

Treat this document as the authoritative specification for SecureFlow. Preserve the product vision, architecture, stack, security requirements and development sequence.

The project must be built incrementally, tested thoroughly and remain maintainable.

Do not begin implementing Phase 2 or any later phase until Phase 1 has been completed, verified and explicitly approved by the user.
