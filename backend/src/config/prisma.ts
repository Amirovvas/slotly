import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env, isProduction } from "./env.js";

// Single PrismaClient per process. Runtime uses the pooled DATABASE_URL.
/**
 * Pool tuned for a remote database: opening a connection (TCP + TLS + pooler auth)
 * costs several round trips (~2 s to the Supabase region), while a query on an open
 * connection is one round trip. pg's default closes idle connections after 10 s, so
 * after any short pause the next request paid the full reconnect. Keep them open.
 */
export const POOL_SIZE = 10;
const createPrismaClient = () =>
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: env.DATABASE_URL,
      max: POOL_SIZE,
      idleTimeoutMillis: 10 * 60_000,
      keepAlive: true,
      connectionTimeoutMillis: 15_000,
    }),
    log: isProduction ? ["error"] : ["warn", "error"],
    // Interactive transactions do several round trips; with a remote DB the
    // Prisma defaults (2 s wait / 5 s run) are too tight.
    transactionOptions: { maxWait: 10_000, timeout: 20_000 },
  });

const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createPrismaClient> };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!isProduction) {
  // Avoid exhausting connections on hot reload in development.
  globalForPrisma.prisma = prisma;
}

/**
 * Opens a few pool connections at startup in parallel, so the first visitors don't
 * each pay the ~2 s connection setup. Best effort: failures are only logged.
 */
export async function warmUpPool(connections = 4) {
  const started = Date.now();
  await Promise.all(Array.from({ length: connections }, () => prisma.$queryRaw`SELECT 1`));
  return Date.now() - started;
}
