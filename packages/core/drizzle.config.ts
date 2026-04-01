import { defineConfig } from 'drizzle-kit';

const devMode = process.env.DEV_MODE || 'core';
const databaseUrl = process.env.DATABASE_URL || '';
// Use admin URL for Drizzle Studio/push so it bypasses RLS (admin_role has BYPASSRLS)

const extendConfig = devMode === 'basic' ? { driver: 'pglite' as const } : {};

/**
 * Drizzle configuration.
 * @link https://orm.drizzle.team/docs/drizzle-config-file
 */
export default defineConfig({
  schema: './db/schema.ts',
  out: './db/migrations',
  dialect: 'postgresql',
  casing: 'snake_case',
  migrations: {
    table: '_drizzle_migrations',
    schema: 'public',
  },
  entities: {
    roles: false,
  },
  ...extendConfig,
  dbCredentials: {
    url: databaseUrl
  },
});