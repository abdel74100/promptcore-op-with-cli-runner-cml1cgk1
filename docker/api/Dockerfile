# Development Dockerfile for API
FROM node:18-alpine AS base

# Install pnpm
RUN npm install -g pnpm@8

WORKDIR /app

# Copy workspace configuration
COPY pnpm-workspace.yaml ./
COPY package.json pnpm-lock.yaml* ./

# Development stage
FROM base AS development

# Copy all package.json files for dependency installation
COPY packages/*/package.json ./packages/
COPY apps/*/package.json ./apps/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Generate Prisma Client
RUN pnpm --filter @ecommerce/api exec prisma generate || true

# Expose port
EXPOSE 3000

# Start development server
CMD ["pnpm", "--filter", "@ecommerce/api", "dev"]

# Production stage
FROM base AS builder

# Copy all package.json files
COPY packages/*/package.json ./packages/
COPY apps/*/package.json ./apps/

# Install dependencies including dev dependencies for build
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Generate Prisma Client
RUN pnpm --filter @ecommerce/api exec prisma generate || true

# Build packages and API
RUN pnpm build:packages
RUN pnpm build:api

# Production dependencies only
RUN pnpm install --prod --frozen-lockfile

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

# Copy built application
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/package.json ./package.json

# Expose port
EXPOSE 3000

# Start production server
CMD ["node", "dist/index.js"]
