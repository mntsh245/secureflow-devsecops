# SecureFlow

Enterprise-grade DevSecOps Management SaaS Platform.

> **Current Status:** Phases 1–11 code complete (`MASTER_PROJECT_SPEC.md` v1.0).  
> Interactive OpenAPI docs: `http://localhost:5000/api/v1/docs` (spec at `/api/v1/openapi.json`).  
> See [`docs/HANDOFF.md`](./docs/HANDOFF.md) for the complete status overview, local DB follow-ups, and remaining production AWS/SMTP/S3 provisioning steps.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Monorepo | npm workspaces |
| Frontend | React 19, TypeScript (strict), Vite 6, Tailwind CSS 4, React Router, TanStack Query, Lucide Icons |
| Backend | Node.js, Express 4, TypeScript (strict), Zod, Argon2id, Cookie-based sessions, CSRF protection, Rate limiting |
| Database | PostgreSQL 16 (Docker Compose) + Prisma ORM 6 |
| Testing | Vitest + Supertest (backend), Vitest + React Testing Library (frontend) |
| CI | GitHub Actions (`.github/workflows/ci.yml`) |

See [`MASTER_PROJECT_SPEC.md`](./MASTER_PROJECT_SPEC.md) for the complete architecture, API contracts, security model, and phase roadmap.

---

## Repository Structure (Phase 1)

```text
.
├── frontend/                  # Vite + React + TypeScript foundation app (port 5173)
├── backend/                   # Modular Express + TypeScript + Prisma API (port 5000)
│   └── src/
│       ├── config/            # Environment validation (Zod) and Prisma client
│       ├── controllers/       # Route handlers
│       ├── middleware/        # Validation, 404, and centralized error handling
│       ├── routes/            # /api/v1 routers
│       ├── services/          # Business logic
│       ├── utils/             # Shared helpers
│       ├── app.ts             # Express app factory
│       └── server.ts          # Server entrypoint & graceful shutdown
├── database/
│   └── prisma/                # Prisma schema & migrations
├── infrastructure/
│   └── docker/                # Docker documentation/future configs
├── .github/
│   └── workflows/ci.yml       # Initial CI workflow
├── docs/                      # Progressive project documentation
├── docker-compose.yml         # Local PostgreSQL service
├── .env.example               # Environment variable template
├── MASTER_PROJECT_SPEC.md     # Authoritative product specification
└── package.json               # Root npm workspace scripts
```

---

## Prerequisites

- **Node.js** `>= 20.0.0` (verified with `v24.18.0`)
- **npm** `>= 10.0.0`
- **Git**
- **Docker Desktop** with Docker Compose (for local PostgreSQL)

---

## Installation & Setup

### 1. Install dependencies

From the project root:

```powershell
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and replace the placeholder password with a local development password (never commit `.env`):

```powershell
Copy-Item .env.example .env
```

Ensure `POSTGRES_PASSWORD` and the password inside `DATABASE_URL` match.

### 3. Start PostgreSQL with Docker Compose

```powershell
npm run db:up
```

Check container health:

```powershell
docker compose ps
```

### 4. Generate Prisma client and apply migrations

```powershell
npm run db:generate
npm run db:migrate:deploy
```

(When creating new schema migrations in development, use `npm run db:migrate`.)

---

## Running Locally

Open two terminals from the project root:

**Backend (port 5000):**
```powershell
npm run dev:backend
```

**Frontend (port 5173):**
```powershell
npm run dev:frontend
```

- Frontend URL: `http://localhost:5173`
- Backend health check: `http://localhost:5000/api/v1/health`

The Vite dev server proxies `/api` requests to `http://localhost:5000`.

---

## Health-Check Endpoint

`GET /api/v1/health`

**Healthy response (`200 OK`):**
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-12-25T00:00:00.000Z"
}
```

**Database unreachable response (`503 Service Unavailable`):**
```json
{
  "status": "degraded",
  "database": "disconnected",
  "timestamp": "2026-12-25T00:00:00.000Z"
}
```

---

## Useful Commands

| Command | Description |
| --- | --- |
| `npm run typecheck` | Type-check backend and frontend with strict TypeScript |
| `npm run build` | Build backend and frontend |
| `npm test` | Run backend Vitest foundation tests |
| `npm run db:up` | Start PostgreSQL container |
| `npm run db:down` | Stop PostgreSQL container |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Create and apply migrations (dev) |
| `npm run db:migrate:deploy` | Apply existing migrations |
| `npm run db:status` | Check Prisma migration status |

---

## Troubleshooting

- **`POSTGRES_PASSWORD` error on `docker compose up`:** Ensure `.env` exists in the project root with `POSTGRES_PASSWORD` set.
- **Database shows `disconnected` on `/api/v1/health`:** Confirm Docker Desktop is running, `docker compose ps` shows `healthy`, and `DATABASE_URL` in `.env` matches `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, and `POSTGRES_PORT`.
- **Port `5173` or `5000` already in use:** Stop the conflicting process or change `BACKEND_PORT` in `.env` (and update `frontend/vite.config.ts` proxy target if changing the backend port).
- **PowerShell `docker compose` unknown command:** Verify Docker Desktop is installed and running and the Compose plugin is enabled.
