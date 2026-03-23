FROM oven/bun:latest-slim

WORKDIR /app

# FIX: Added 'drizzle-orm' to the install command
RUN bun add drizzle-kit@latest drizzle-orm@latest pg zod

# Copy config
COPY drizzle.config.ts .

EXPOSE 4983

# Host 0.0.0.0 is required for Docker networking
CMD ["bun", "x", "drizzle-kit", "studio", "--host", "0.0.0.0"]