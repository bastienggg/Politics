# syntax=docker/dockerfile:1

# ── Dépendances ───────────────────────────────────────────────
FROM node:24-alpine AS deps
WORKDIR /app
COPY package*.json prisma.config.ts ./
COPY prisma ./prisma
# postinstall lance « prisma generate » (client dans src/generated/prisma)
RUN npm ci

# ── Build Next.js (standalone) ────────────────────────────────
FROM node:24-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build

# ── Outils : migrations et scripts d'administration ───────────
FROM node:24-alpine AS tools
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app ./
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

# ── Image finale : uniquement le serveur compilé ──────────────
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Dossier où Next écrit son cache de rendu (sinon une erreur ENOENT à chaque page).
RUN mkdir -p .next/server/route-cache .next/cache/images && chown -R nextjs:nodejs .next
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "server.js"]
