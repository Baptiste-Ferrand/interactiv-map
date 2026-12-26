# syntax=docker/dockerfile:1

# --- Compilation -------------------------------------------------------------
# Le site produit est indépendant de l'architecture : il est compilé une seule
# fois, sur celle de la machine de build, sans émulation.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# demo (par défaut), documentaire ou publication : voir data/README.md
ARG FE_MODE=demo
RUN FE_MODE="$FE_MODE" npx vite build

# --- Exécution ----------------------------------------------------------------
# nginx sans privilèges : utilisateur non root, port 8080.
# Aucun RUN ici : l'image arm64 se construit sans émulation.
FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/healthz"]
