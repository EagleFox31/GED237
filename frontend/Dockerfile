# Node major: keep in sync with frontend/.nvmrc (checked by Frontend CI).
ARG NODE_VERSION=24

# Development image: keep Vite/HMR for local docker-compose usage.
FROM node:${NODE_VERSION}-alpine AS development

WORKDIR /app

COPY package*.json ./
RUN HUSKY=0 npm ci

COPY . .

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host"]


# Build stage: dev tooling (Vite/esbuild) is needed only to produce static assets.
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN HUSKY=0 npm ci

COPY . .

# Login screen demo profiles: same LOGIN_DEMO_HINTS as the API (false hides them).
ARG VITE_LOGIN_DEMO_HINTS=true
ENV VITE_LOGIN_DEMO_HINTS=${VITE_LOGIN_DEMO_HINTS}
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=${VITE_API_URL}
ARG VITE_APP_VERSION=
ENV VITE_APP_VERSION=${VITE_APP_VERSION}
# Per-file upload cap shown and checked before sending; keep equal to the API's MAX_UPLOAD_SIZE_MB.
ARG VITE_MAX_UPLOAD_SIZE_MB=100
ENV VITE_MAX_UPLOAD_SIZE_MB=${VITE_MAX_UPLOAD_SIZE_MB}
# Public origin for the link preview image (og:image); empty = no image in link previews.
ARG VITE_PUBLIC_URL=
ENV VITE_PUBLIC_URL=${VITE_PUBLIC_URL}
RUN npm run build


# Production/runtime image: ship only compiled assets, not node_modules or
# build-time binaries such as esbuild. This materially reduces the attack
# surface and prevents build-tool CVEs from appearing in the runtime image.
FROM nginx:stable-alpine AS production

# Pick up Alpine security fixes released after the upstream image was built
# (e.g. brotli-libs CVE-2026-111497), so the Trivy gate does not depend on it.
RUN apk upgrade --no-cache

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
