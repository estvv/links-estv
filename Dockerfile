# Build context: repo root (npm workspace: web).
FROM node:24-bookworm-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY web/package.json web/
RUN npm ci --workspace web --include-workspace-root=false --no-audit --no-fund

COPY web web
ENV NEXT_TELEMETRY_DISABLED=1
# Baked into the client bundle: the public address of the portals.
ARG NEXT_PUBLIC_APP_URL=https://links.estv.fr
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
RUN npm run build -w web

FROM node:24-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl wget && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# The migrations run at start, before the server (same Prisma as the build).
RUN npm install -g prisma@6.19.3 --no-audit --no-fund

COPY --from=builder /app/web/.next/standalone ./
COPY --from=builder /app/web/.next/static ./web/.next/static
COPY --from=builder /app/web/public ./web/public
COPY --from=builder /app/web/prisma ./web/prisma

RUN mkdir -p /app/data && chown -R node:node /app/data
USER node

ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 DATABASE_URL=file:/app/data/links.db
EXPOSE 3000

CMD ["sh", "-c", "prisma migrate deploy --schema web/prisma/schema.prisma && exec node web/server.js"]
