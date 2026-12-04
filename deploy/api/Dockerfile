# NSBM ICU API (Node.js) — build from the repository root:
#   docker build -f deploy/api/Dockerfile -t nsbm-icu-api .

FROM node:22-alpine AS build
WORKDIR /server
# Install first, so the package layer is cached until the lock file changes.
COPY server/package.json server/package-lock.json ./
COPY server/prisma ./prisma
RUN npm ci --no-audit --no-fund
COPY server/tsconfig.json server/tsconfig.build.json ./
COPY server/src ./src
RUN npx prisma generate && npm run build && npm prune --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
COPY --from=build --chown=node:node /server/node_modules ./node_modules
COPY --from=build --chown=node:node /server/dist ./dist
COPY --from=build --chown=node:node /server/prisma ./prisma
COPY --from=build --chown=node:node /server/package.json ./
# Runs unprivileged on port 8080; TLS is terminated by the proxy in front. Migrations apply on start-up.
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/health/live || exit 1
CMD ["node", "dist/main.js"]
