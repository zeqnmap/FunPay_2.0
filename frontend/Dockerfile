FROM node:24-alpine AS checks
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json vite.config.mjs ./
COPY src ./src
COPY tests ./tests
RUN npm test && npm run typecheck && npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=checks /app/dist /usr/share/nginx/html
