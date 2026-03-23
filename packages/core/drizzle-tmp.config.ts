import { defineConfig } from "drizzle-kit";
export default defineConfig({
  schema: "./db/tables/chat/chat_bans.ts",
  out: "./migrations-tmp",
  dialect: "postgresql",
  dbCredentials: { url: "postgres://localhost/test" },
});
