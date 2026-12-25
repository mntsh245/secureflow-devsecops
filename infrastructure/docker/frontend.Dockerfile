# Multi-stage production Dockerfile for SecureFlow Frontend
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/

RUN npm ci --workspace=frontend --include-workspace-root
COPY frontend ./frontend

RUN npm run build --workspace=frontend

FROM nginx:1.27-alpine AS runner
COPY infrastructure/nginx/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/frontend/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
