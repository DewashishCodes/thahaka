# syntax=docker/dockerfile:1

# ---- build: install all deps, build client (Vite) and server (esbuild bundle) ----
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
COPY shared/package.json shared/
# npm can crash with "Exit handler never called!" and still exit 0 (seen behind a TLS proxy); fail here, not later.
RUN npm ci --no-audit --no-fund && test -x node_modules/.bin/tsc && test -x node_modules/.bin/vite
COPY . .
RUN npm run build

# ---- runtime: the server bundle has no runtime deps, so no node_modules ----
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/client/dist client/dist
USER node
EXPOSE 3000
CMD ["node", "server/dist/index.js"]
