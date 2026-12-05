FROM node:24-alpine AS checks
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json vite.config.mjs ./
COPY src ./src
COPY tests ./tests
RUN npm test && npm run typecheck && npm run build

FROM node:24-bookworm-slim AS browser-checks
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci && npx --no-install playwright-core install --with-deps chromium
COPY browser-tests ./browser-tests
ENV CI=true LANG=C.UTF-8 LC_ALL=C.UTF-8
CMD ["npm", "run", "test:browser"]

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=checks /app/dist /usr/share/nginx/html
