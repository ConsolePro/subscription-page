FROM node:24-trixie-slim AS build
WORKDIR /work
RUN apt-get update && apt-get install -y --no-install-recommends zip && rm -rf /var/lib/apt/lists/*
COPY backend/package*.json backend/tsconfig*.json backend/.npmrc ./backend/
COPY frontend/package*.json frontend/.npmrc ./frontend/
RUN cd backend && npm ci --no-audit --no-fund && cd ../frontend && npm ci --no-audit --no-fund
COPY . .
RUN node --test frontend/bitcraze/rules.test.mjs && node frontend/bitcraze/build.mjs
# Only the access log format changes. Avoid logging subscription URLs and client addresses.
RUN cd backend && sed -i '/morgan($/{n;s/.*:remote-addr.*$/            ":method :status :res[content-length]",/;}' src/main.ts && \
    ! grep -q 'remote-addr.*:url' src/main.ts && npm run build && npm run trace
RUN mkdir -p /opt/app && ln -s /work/frontend/dist /opt/app/frontend && \
    node frontend/bitcraze/smoke.mjs --container

FROM node:24-trixie-slim
WORKDIR /opt/app
LABEL org.opencontainers.image.title="BitCraze Network Subscription Page" \
      org.opencontainers.image.source="https://github.com/ConsolePro/subscription-page" \
      org.opencontainers.image.version="1.0.0-beta.1" \
      org.opencontainers.image.licenses="AGPL-3.0"
COPY --from=build /work/backend/dist ./dist
COPY --from=build /work/frontend/dist ./frontend
COPY --from=build /work/backend/docker-entrypoint.sh ./
ENV NODE_ENV=production APP_PORT=3010
USER node
HEALTHCHECK --interval=20s --timeout=5s --start-period=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.APP_PORT+'/internal/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/bin/sh","docker-entrypoint.sh"]
CMD ["node","dist/main.js"]
