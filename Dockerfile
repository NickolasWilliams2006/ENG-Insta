# Synapse — one long-running Node server with SQLite + uploads on a persistent volume.
# Works on Railway, Render, Fly.io or any Docker host. Mount a volume at /data to keep data.

ARG NODE_IMAGE=node:22-bookworm-slim

FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
# better-sqlite3 ships prebuilt binaries; skipping install scripts stops npm ci from forcing a
# source compile (which would need Python and a C++ toolchain). esbuild works without its script.
RUN npm ci --ignore-scripts
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM ${NODE_IMAGE}
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    DATA_DIR=/data \
    PORT=3000
# The seed script (tsx) runs at startup, so dev dependencies stay in the image.
COPY --from=build /app /app
RUN mkdir -p /data
EXPOSE 3000
# Applies migrations, loads the demo data on first boot (skipped if already present), then serves.
CMD ["npm", "run", "start:prod"]
