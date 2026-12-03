import { defineConfig } from "vitest/config";

// Unit/HTTP tests use dummy env and never touch real services.
// RUN_DB_TESTS=true → integration tests use the real backend/.env instead.
const realDb = process.env.RUN_DB_TESTS === "true";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: realDb ? 60_000 : 5_000,
    hookTimeout: realDb ? 60_000 : 10_000,
    env: realDb
      ? { NODE_ENV: "test" }
      : {
          NODE_ENV: "test",
          DATABASE_URL: "postgresql://test:test@localhost:5432/slotly_test",
          DIRECT_URL: "postgresql://test:test@localhost:5432/slotly_test",
          SUPABASE_URL: "https://example.supabase.co",
          SUPABASE_ANON_KEY: "test-anon-key",
          FRONTEND_URL: "http://localhost:3000",
        },
  },
});
