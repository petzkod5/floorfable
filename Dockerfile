FROM node:26-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build \
  && cp -r public .next/standalone/ \
  && cp -r .next/static .next/standalone/.next/ \
  && node scripts/copy-worker-packages.ts .next/standalone

FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661
LABEL org.opencontainers.image.title="Floorfable" \
  org.opencontainers.image.description="Turn a floor plan into a 3D home you can walk through" \
  org.opencontainers.image.source="https://github.com/petzkod5/floorfable" \
  org.opencontainers.image.licenses="MIT"
WORKDIR /app
ENV NODE_ENV=production \
  HOSTNAME=0.0.0.0 \
  PORT=3000 \
  MALLOC_ARENA_MAX=2
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/LICENSE.md ./
COPY --from=build /app/scripts/migrate.ts /app/scripts/worker.ts \
  /app/scripts/make-backup-keys.ts /app/scripts/back-up.ts /app/scripts/check-backup.ts \
  /app/scripts/fetch-backup.ts /app/scripts/prepare-restored.ts \
  /app/scripts/upload-static.ts \
  ./scripts/
COPY --from=build /app/src/lib ./src/lib
COPY --from=build /app/src/server ./src/server
COPY --from=build /app/services/catalog/src/contract.ts ./services/catalog/src/
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=1s \
  CMD ["/nodejs/bin/node", "--eval", "fetch(`http://127.0.0.1:${process.env.PORT}/api/health`).then(({ ok }) => process.exit(ok ? 0 : 1), () => process.exit(1))"]
CMD ["server.js"]
