# Spice Route: Cookbook by Aupee — one image: API + built web app + Chromium for diary PDFs.
FROM node:22-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci --no-audit --no-fund
COPY web web
RUN npm run build -w web

FROM node:22-trixie-slim
ENV NODE_ENV=production DATA_DIR=/data UPLOAD_DIR=/data/uploads SCRAPE_DATA_DIR=/data/stores \
    CHROME_PATH=/usr/bin/chromium PORT=8080 TZ=Asia/Dhaka
# chromium + fonts for the PDF diary, pg_dump (v17) for nightly backups, tini as PID 1
RUN apt-get update && apt-get install -y --no-install-recommends \
      chromium fonts-noto-core fonts-beng tini postgresql-client-17 ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci --omit=dev --workspace server --include-workspace-root --no-audit --no-fund && npm cache clean --force
COPY server server
COPY data/seed data/seed
COPY data/stores /app/seed-stores
COPY web/public/brand web/public/brand
COPY --from=build /app/web/dist web/dist
COPY deploy/docker-entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint && mkdir -p /data && chown -R node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["tini", "--", "entrypoint"]
CMD ["node", "server/src/index.ts"]
