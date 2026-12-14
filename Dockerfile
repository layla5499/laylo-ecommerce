# LAYLA E-Commerce - single-service image: Express API + built React SPA (SERVE_FRONTEND=true).
# Deployed to Railway with `railway up` from this folder (Railway builds it remotely) - no GitHub needed.
FROM node:20-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json .npmrc ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
RUN npm ci
COPY backend backend
COPY frontend frontend
RUN npx -w backend prisma generate && npm run build -w frontend \
 # The embedded dev database is not used in production - drop its binaries.
 && rm -rf node_modules/embedded-postgres node_modules/@embedded-postgres

FROM node:20-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production SERVE_FRONTEND=true PORT=8080
COPY --from=build /app /app
RUN rm -rf backend/.env backend/.pgdata backend/tests && chown -R node:node /app
USER node
EXPOSE 8080
# Apply pending migrations, then replace the shell with Node so it receives SIGTERM on redeploys.
# Railway injects PORT at runtime (overrides the default above).
CMD ["sh", "-c", "cd backend && npx prisma migrate deploy && exec node src/server.js"]
