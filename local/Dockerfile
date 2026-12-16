# Context = repo root. Targets: gateway (web + proxy), core (API and worker).
FROM node:22-slim AS web
RUN corepack enable && corepack prepare pnpm@10.27.0 --activate
WORKDIR /app
COPY web ./web
COPY core/src/editor-shared ./core/src/editor-shared
WORKDIR /app/web
RUN pnpm install --frozen-lockfile
# Same-origin API/sockets: the one build works on localhost and behind the share tunnel.
RUN VITE_API_URL=/api VITE_API_SOCKET_URL=same-origin pnpm build

FROM nginx:1.27-alpine AS gateway
COPY --from=web /app/web/dist/client /usr/share/nginx/html
COPY local/nginx.conf /etc/nginx/conf.d/default.conf

FROM node:22-slim AS core
RUN corepack enable && apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app/core
COPY core ./
COPY local/set-cors.mjs ./set-cors.mjs
RUN pnpm install --frozen-lockfile && DATABASE_URL=postgresql://x@x/x pnpm exec prisma generate && pnpm build
