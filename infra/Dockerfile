FROM oven/bun:1.3.10-slim AS builder

RUN apt-get update && apt-get install -y \
    wget \
    ca-certificates \
    libunwind8 \
    && rm -rf /var/lib/apt/lists/*

# 2. Download and install DragonflyDB binary
# Using the latest stable version for Debian AMD64
RUN wget -qO- https://github.com/dragonflydb/dragonfly/releases/latest/download/dragonfly-x86_64.tar.gz | tar xz \
    && mv dragonfly-x86_64 /usr/local/bin/dragonfly


WORKDIR /app

# Copy the entire mono-repo
COPY . .

# Prune the workspace strictly for the "server" app and its dependencies
RUN bunx turbo prune server --docker

FROM oven/bun:1.3.10-slim AS installer
WORKDIR /app

# Copy the pruned lockfiles and json configs
COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/bun.lock ./bun.lock

# Install dependencies for the server graph
RUN bun install --frozen-lockfile

# Copy the core sources and API
COPY --from=builder /app/out/full/ .

# Build the server package
RUN bunx turbo run build --filter=server

FROM oven/bun:1.3.10-slim AS runner
WORKDIR /app

ENV NODE_ENV="production"
ENV PORT="3000"

# Copy the built application from the installer stage
COPY --from=installer /app .
COPY --from=builder /usr/local/bin/dragonfly /usr/local/bin/dragonfly
EXPOSE 3000

# Switch context to the server app directory and run
WORKDIR /app/apps/server
# RUN printf "#!/bin/sh\n# --memlock=-1 is recommended for Dragonfly performance\n# --maxmemory limits RAM usage so it doesn't fight with Bun\ndragonfly --logtostderr --bind 127.0.0.1 --port 6379 --maxmemory 256MB &\nbun run start\n" > start.sh && chmod +x start.sh
RUN echo '#!/bin/sh\n\
# --memlock=-1 is recommended for Dragonfly performance\n\
# --maxmemory limits RAM usage so it doesn'\''t fight with Bun\n\
dragonfly --logtostderr --bind 127.0.0.1 --port 6379 --maxmemory 256MB & \n\
bun run start' > ./start.sh && chmod +x start.sh


 CMD ["./start.sh"]