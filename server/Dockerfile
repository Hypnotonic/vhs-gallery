FROM node:24-slim AS base
WORKDIR /app
# Prisma needs it to talk to the database
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build && npm prune --omit=dev

FROM base
ENV NODE_ENV=production PORT=5107 STORAGE_DIR=/app/storage
COPY --from=build /app/package.json /app/prisma.config.ts ./
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# A new volume takes its owner from here
RUN mkdir storage && chown node:node storage
USER node
EXPOSE 5107
HEALTHCHECK --interval=10s --timeout=5s --start-period=60s --retries=5 \
  CMD ["node", "-e", "fetch('http://localhost:5107/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Brings the tables up to date first
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && exec node dist/src/main"]
