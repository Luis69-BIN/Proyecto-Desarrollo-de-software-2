# syntax=docker/dockerfile:1.7
# ---------------------------------------------------------------------------
# Frontend Angular - build de producción + Nginx
# ---------------------------------------------------------------------------
FROM node:24-alpine AS build
WORKDIR /app

# URL pública de Keycloak inyectada en el build (por defecto, desarrollo local).
ARG KEYCLOAK_URL=http://localhost:8081

COPY package*.json ./
RUN npm ci

COPY . .
RUN sed -i "s|http://localhost:8081|${KEYCLOAK_URL}|g" \
        src/environments/environment.production.ts \
    && npm run build -- --configuration production

# ---------------------------------------------------------------------------
FROM nginx:1.29-alpine AS runtime

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/*/browser /usr/share/nginx/html

EXPOSE 80
