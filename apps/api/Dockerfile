# syntax=docker/dockerfile:1
# Build from the repo root: docker build -f apps/api/Dockerfile .
# (npm workspaces share one package-lock.json at the root.)

FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

# ---- build: all dependencies + compile TypeScript ----
FROM base AS build
RUN npm ci -w api
COPY apps/api apps/api
RUN npm run build -w api

# ---- runtime: production dependencies + compiled code + SQL migrations ----
FROM base AS runtime
ENV NODE_ENV=production
RUN npm ci -w api --omit=dev && npm cache clean --force
COPY --from=build /app/apps/api/dist apps/api/dist
COPY apps/api/drizzle apps/api/drizzle
WORKDIR /app/apps/api
USER node
EXPOSE 4000
# Migrations run on startup; an empty database gets the demo data (SEED_DEMO=false to skip).
CMD ["node", "dist/main.js"]
