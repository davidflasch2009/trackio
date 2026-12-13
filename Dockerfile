FROM node:24-slim AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@12.9.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY patches ./patches
COPY packages/core/package.json ./packages/core/
COPY apps/server/package.json ./apps/server/
COPY apps/web/package.json ./apps/web/

RUN pnpm install --frozen-lockfile --filter @trackio/server... --filter @trackio/web...

COPY packages/core ./packages/core
COPY apps/server ./apps/server
COPY apps/web ./apps/web

ARG VITE_SERVER_URL=""
ENV VITE_SERVER_URL=$VITE_SERVER_URL
RUN pnpm --filter @trackio/web build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["pnpm", "--filter", "@trackio/server", "start"]
