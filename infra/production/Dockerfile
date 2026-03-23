# Stage 1: Prune monorepo
FROM oven/bun:1.3 as pruner
WORKDIR /app
# RUN apt-get update && apt-get install -y curl
# RUN curl -L https://github.com/vercel/turbo/releases/download/v2.3.3/turbo-linux-64.tar.gz |
tar -xz -C /tmp && mv /tmp/turbo /usr/local/bin/turbo
RUN bun install -g turbo@canary
COPY . .
RUN turbo prune --scope=server --scope=client --docker

# Stage 2: Build the application
FROM oven/bun:1.3 as builder
WORKDIR /app

# Copy pruned locks and package.jsons
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/bun.lock /app/bun.lock

# Install dependencies
RUN bun install 

# Copy pruned source code
COPY --from=pruner /app/out/full/ .
# Build client and server
RUN bun run build

# Stage 3: Final production image
FROM oven/bun:1.3-slim as runner
WORKDIR /app

# Set environment to production
ENV NODE_ENV=production

# Copy built artifacts from builder
COPY --from=builder /app/apps/server/dist ./dist
COPY --from=builder /app/apps/server/package.json ./package.json
COPY --from=builder /app/apps/client/dist ./public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages

# Optional: Copy migrations if needed for release command
# COPY --from=builder /app/packages/db/drizzle ./drizzle

# Expose the port Hono is listening on
EXPOSE 3000

# Start the server
CMD ["bun", "run", "dist/index.mjs"]
