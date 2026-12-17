# Cloud-agnostic container for the Aegis MVP (Next.js 14 + Prisma + Postgres).
# Same image runs on Azure Container Apps now and AKS later — no rework.
# The team builds from its own registry; CI and other builders can pass
#   --build-arg BASE_IMAGE=node:22-slim
ARG BASE_IMAGE=aegisacr94231.azurecr.io/node:22-slim
FROM ${BASE_IMAGE}

WORKDIR /app

# Prisma needs openssl + CA certs on Debian.
RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install dependencies (incl. devDeps needed to build).
COPY package.json package-lock.json ./
RUN npm ci

# App source.
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
# Placeholder so the var exists during build. Prisma Client connects lazily
# (only on first query), so the real DATABASE_URL is injected at runtime.
ENV DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"

# Generate the Prisma client and build the Next.js app.
RUN npx prisma generate && npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# At startup: sync schema to the database (idempotent), then serve.
CMD ["sh", "-c", "npx prisma db push --accept-data-loss && npm run start"]
