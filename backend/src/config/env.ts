import { config as loadEnv } from "dotenv";
import { fileURLToPath } from "node:url";
import { z } from "zod";

// Load backend/.env regardless of the process cwd (works from src/ and dist/).
loadEnv({ path: fileURLToPath(new URL("../../.env", import.meta.url)), quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),

  // Pooled connection (Supabase transaction pooler, port 6543) — used by the app at runtime.
  DATABASE_URL: z.string().min(1),
  // Direct / session connection (port 5432) — used by Prisma migrations only.
  DIRECT_URL: z.string().min(1),

  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  // Bypasses RLS. Backend only. Optional until admin operations (storage, user mgmt) need it.
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),

  // Comma-separated list of allowed origins for CORS.
  FRONTEND_URL: z.string().min(1),

  // Background jobs (reminders, waitlist offer expiry). Disable on extra instances if needed.
  ENABLE_JOBS: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Fail fast on misconfiguration; print only variable names, never values.
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
// Browsers send the Origin without a trailing slash; tolerate "https://site.app/" in config.
export const allowedOrigins = env.FRONTEND_URL.split(",").map((origin) => origin.trim().replace(/\/+$/, ""));
