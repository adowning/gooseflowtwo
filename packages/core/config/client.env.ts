import { z } from "zod";

/**
 * Vite env validation for client-side access
 * Vite automatically prefixes env variables with VITE_ and makes them available via import.meta.env
 */
const ClientEnvSchema = z.object({
  VITE_API_URL: z.string().default("/"),
});

export const clientEnv = ClientEnvSchema.parse(import.meta.env);
