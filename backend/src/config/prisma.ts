import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env, isProduction } from "./env.js";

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
    transactionOptions: { maxWait: 10_000, timeout: 20_000 },
  });

const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createPrismaClient> };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!isProduction) {
  globalForPrisma.prisma = prisma;
}

export async function warmUpPool(connections = 4) {
  const started = Date.now();
  await Promise.all(Array.from({ length: connections }, () => prisma.$queryRaw`SELECT 1`));
  return Date.now() - started;
}
