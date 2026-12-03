import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { POOL_SIZE, prisma, warmUpPool } from "./config/prisma.js";
import { startScheduler } from "./jobs/scheduler.js";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`Slotly API listening on http://localhost:${env.PORT}/api/v1 (${env.NODE_ENV})`);
});

warmUpPool(POOL_SIZE)
  .then((ms) => logger.info(`Database pool warmed up in ${ms} ms`))
  .catch((err) => logger.warn({ err }, "Database pool warm-up failed"));

const stopScheduler = env.ENABLE_JOBS ? startScheduler() : () => undefined;

async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  stopScheduler();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  // Force exit if connections don't close in time.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Unhandled promise rejection");
});
