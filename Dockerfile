FROM node:22-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY index.html postcss.config.cjs tailwind.config.cjs tsconfig.json vite.config.ts ./
COPY public/ ./public/
COPY src/ ./src/

ARG VITE_DEMO_MODE=true
ARG VITE_SUPABASE_URL=
ARG VITE_SUPABASE_PUBLISHABLE_KEY=
RUN npm run build

FROM nginx:stable-alpine
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 80
