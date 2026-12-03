import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma CLI config (migrations, generate, studio).
// Migrations use DIRECT_URL (direct / session-mode connection) — the
// transaction pooler used at runtime (DATABASE_URL) does not support them.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DIRECT_URL"],
  },
});
