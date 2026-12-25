# SecureFlow Deployment Guide

## Local Development
1. Start Docker Desktop and copy `.env.example` to `.env` (replace all `CHANGE_ME_*` placeholders; remove duplicate `database/prisma/.env` if present).
2. Start PostgreSQL and apply all migrations:
   ```powershell
   npm run db:up
   npm run db:migrate:deploy
   ```
3. Run backend and frontend in separate terminals:
   ```powershell
   npm run dev:backend   # http://localhost:5000 (Swagger: /api/v1/docs)
   npm run dev:frontend  # http://localhost:5173
   ```

## Production Docker Images
- Backend: `infrastructure/docker/backend.Dockerfile` (multi-stage non-root Node 22 Alpine, health check `/api/v1/health`)
- Frontend: `infrastructure/docker/frontend.Dockerfile` + `infrastructure/nginx/nginx.conf` (SPA fallback, `/api/` reverse proxy, security headers)

## AWS Deployment Setup (No Permanent Access Keys)
1. Create an AWS IAM OIDC Identity Provider for `token.actions.githubusercontent.com`.
2. Create an IAM role using `infrastructure/aws/iam-github-oidc-trust-policy.json` (replace `<AWS_ACCOUNT_ID>`, `<GITHUB_ORG>`, `<GITHUB_REPO>`).
3. Provision private ECR repositories (`secureflow-backend`, `secureflow-frontend`), private S3 bucket with `infrastructure/aws/s3-lifecycle-policy.json`, EC2 instance with Docker, and CloudWatch log groups.
4. Set GitHub repository variables: `AWS_OIDC_ROLE_ARN`, `AWS_REGION`, `AWS_ECR_REGISTRY`, `STAGING_BASE_URL`.
5. Configure GitHub Environments (`staging` and `production` with required reviewers for manual production approval).
6. Use `.github/workflows/deploy-staging.yml` (push to ECR + deploy staging + OWASP ZAP baseline DAST) and `.github/workflows/deploy-production.yml` (immutable `sha256:` digest promotion via `infrastructure/aws/ec2-deploy-script.sh` with automatic rollback on failed health check).
