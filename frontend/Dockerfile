# Frontend Dockerfile (multi-stage) for Railway
FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

COPY . .
ARG REACT_APP_BACKEND_URL
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL
RUN yarn build

# --- Production stage ---
FROM nginx:alpine
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

ENV PORT=8080
EXPOSE 8080

# Replace $PORT in nginx config at runtime (Railway injects PORT)
CMD ["sh", "-c", "sed -i \"s/listen 8080/listen ${PORT}/g\" /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
