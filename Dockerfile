# syntax=docker/dockerfile:1
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package*.json tsconfig.json .npmrc ./
RUN (npm ci --no-audit --no-fund || npm install --no-audit --no-fund)
COPY libs ./libs
COPY services ./services
COPY workers ./workers
RUN npm run build && npm prune --omit=dev

FROM node:20-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
# Static storefront served by the gateway at /
COPY public ./public
# SERVICE is a path prefix, e.g. services/gateway or workers/notification
ARG SERVICE=services/gateway
ENV SERVICE=${SERVICE}
EXPOSE 3000 9464
CMD ["sh", "-c", "node dist/${SERVICE}/src/main.js"]
