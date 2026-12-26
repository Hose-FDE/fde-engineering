FROM node:26.13.1-alpine AS base
RUN corepack enable && corepack prepare pnpm@12.23.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/starter/package.json ./apps/starter/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY scripts/check-package-manager.mjs ./scripts/check-package-manager.mjs
RUN pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/starter/node_modules ./apps/starter/node_modules
COPY --from=deps /app/packages/ui/node_modules ./packages/ui/node_modules
COPY . .
ARG NEXT_PUBLIC_SEED_MODE=clean
ENV NEXT_PUBLIC_SEED_MODE=${NEXT_PUBLIC_SEED_MODE}
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM node:26.13.1-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV TZ=Asia/Shanghai
ENV PORT=3100
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/starter/.next/standalone ./
COPY --from=builder /app/apps/starter/.next/static ./apps/starter/.next/static
COPY --from=builder /app/apps/starter/public ./apps/starter/public
COPY --from=builder /app/deploy/docker-entrypoint.sh ./docker-entrypoint.sh
COPY --from=builder /app/deploy/validate-production-env.mjs ./validate-production-env.mjs

RUN chmod +x ./docker-entrypoint.sh && mkdir -p /app/storage/uploads && chown -R nextjs:nodejs /app

USER nextjs
EXPOSE 3100

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "apps/starter/server.js"]
