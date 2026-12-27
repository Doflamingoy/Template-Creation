# Dev-mode image: Vite dev server with hot reload, source mounted as a volume
# by docker-compose.yml. Not intended for production deployment.
FROM node:24-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@11.15.1 --activate

# Copy every workspace package's manifest (required for a valid `pnpm install
# --frozen-lockfile` against the workspace lockfile) before the source, so this
# layer is cached until a dependency actually changes.
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN pnpm install --frozen-lockfile

COPY apps/web ./apps/web

WORKDIR /app/apps/web

EXPOSE 5173

CMD ["pnpm", "dev", "--host", "0.0.0.0"]
