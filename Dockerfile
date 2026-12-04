FROM node:22-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS backend-build
COPY . .
RUN npm run build:backend

FROM node:22-bookworm-slim AS backend
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates perl \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=backend-build /app/dist ./dist
EXPOSE 3000
CMD ["node", "dist/main.js"]

FROM dependencies AS frontend-build
ARG VITE_SUPABASE_URL=http://127.0.0.1:54321
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_API_BASE_URL=http://localhost:3000
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
  VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY \
  VITE_API_BASE_URL=$VITE_API_BASE_URL
COPY . .
RUN npm run build:frontend

FROM node:22-bookworm-slim AS frontend
WORKDIR /app
ENV NODE_ENV=production
COPY --from=dependencies /app/package.json ./package.json
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=frontend-build /app/dist ./dist
EXPOSE 4173
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "4173"]
