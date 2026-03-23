import { defineConfig } from "drizzle-kit";

// Use Bun.env if available (Bun runtime), otherwise fall back to process.env
const getDatabaseUrl = (): string => {
  if (typeof Bun !== "undefined" && Bun.env?.DATABASE_URL) {
    return Bun.env.DATABASE_URL;
  }
  const envUrl = process.env.DATABASE_URL;
  if (!envUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  return envUrl;
};

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: getDatabaseUrl(),
  },
});
