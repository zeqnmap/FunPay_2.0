FROM node:24-alpine AS checks
WORKDIR /app
COPY src ./src
COPY tests ./tests
RUN node --test tests/*.test.mjs

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=checks /app/src /usr/share/nginx/html
