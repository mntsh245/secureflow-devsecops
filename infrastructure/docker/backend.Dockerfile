# Multi-stage production Dockerfile for SecureFlow Backend
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY database/prisma database/prisma

RUN npm ci --workspace=backend --include-workspace-root
COPY backend/tsconfig.json backend/
COPY backend/src backend/src

RUN npm run db:generate --workspace=backend && npm run build --workspace=backend

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -S secureflow && adduser -S secureflow -G secureflow

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/backend/package.json ./backend/
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/database/prisma ./database/prisma

USER secureflow
EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/v1/health || exit 1

CMD ["node", "backend/dist/server.js"]
