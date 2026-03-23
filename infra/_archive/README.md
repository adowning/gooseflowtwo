# Archived Infrastructure Files

This directory contains deprecated deployment configuration files that are no longer in active use.

## Files

### production-Dockerfile

Multi-stage Docker build configuration for deploying the Cashflow server to Fly.io. Used the `oven/bun:latest` base image and built only server dependencies. Superseded by the monorepo's current deployment pipeline.

### production-fly.toml

Fly.io application configuration for the main Cashflow production deployment. Defined app name (`cashflow-production-v1`), region (iad - US East), port (8080), and auto-scaling settings. No longer used as deployment has moved to a different platform or configuration.

### redis-fly.toml

Fly.io configuration for a standalone Redis service. Was used for caching and session storage in production. Archived as Redis is now managed differently (possibly via docker-compose locally or a managed Redis service).

### drizzle-Dockerfile

Docker configuration for running Drizzle ORM migrations. Used for database schema management in CI/CD pipelines. Archived as migrations are now run via `bun db:migrate` or directly through the monorepo's database tooling.

## Note

The `infra/docker-compose.yml` file is still active and used for local development.
