# ==============================================================================
# DISTRIBUTIVE COVERING & DISRUPTIONIQ — PRODUCTION MULTI-STAGE DOCKERFILE
# ==============================================================================
FROM node:20-alpine AS frontend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=frontend-builder /app/dist ./dist
COPY server.js ./
COPY server ./server
COPY database ./database
COPY src ./src

# Non-root execution for container hardening
RUN addgroup -S appgroup && adduser -S appuser -G appgroup && mkdir -p data && chown -R appuser:appgroup /app
USER appuser

EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1
CMD ["node", "server.js"]
