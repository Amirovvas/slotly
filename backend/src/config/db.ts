import pg from "pg";
import { env } from "./env.js";
import { logger } from "./logger.js";

pg.types.setTypeParser(pg.types.builtins.INT8, (value) => Number(value));
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => new Date(`${value}T00:00:00.000Z`));
pg.defaults.parseInputDatesAsUTC = true;

export const POOL_SIZE = 10;

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: POOL_SIZE,
  idleTimeoutMillis: 60_000,
  connectionTimeoutMillis: 15_000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
});

pool.on("error", (err) => logger.warn({ err }, "Idle database connection closed"));

export type Db = pg.Pool | pg.PoolClient;

export async function transaction<T>(fn: (tx: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function warmUpPool(connections = 4) {
  const started = Date.now();
  await Promise.all(Array.from({ length: connections }, () => pool.query("SELECT 1")));
  return Date.now() - started;
}
