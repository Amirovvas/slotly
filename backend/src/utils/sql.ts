import type { Db } from "../config/db.js";

const toSnake = (key: string) => key.replace(/[A-Z]/g, (ch) => `_${ch.toLowerCase()}`);

export function columns(alias: string | null, keys: readonly string[]) {
  const prefix = alias ? `${alias}.` : "";
  return keys.map((key) => `${prefix}${toSnake(key)} AS "${key}"`).join(", ");
}

const definedEntries = (data: object) => Object.entries(data).filter(([, value]) => value !== undefined);

export async function insertRow<T>(db: Db, table: string, data: object, returning: string): Promise<T> {
  const entries = definedEntries(data);
  const names = entries.map(([key]) => toSnake(key)).join(", ");
  const params = entries.map((_, i) => `$${i + 1}`).join(", ");
  const { rows } = await db.query(
    `INSERT INTO ${table} (${names}) VALUES (${params}) RETURNING ${returning}`,
    entries.map(([, value]) => value),
  );
  return rows[0] as T;
}

const TABLES_WITH_UPDATED_AT = new Set([
  "users",
  "business_memberships",
  "businesses",
  "branches",
  "employees",
  "services",
  "appointments",
  "reviews",
  "waitlist",
  "loyalty_programs",
]);

export async function updateRow<T>(db: Db, table: string, id: string, data: object, returning: string): Promise<T | null> {
  const entries = definedEntries(data);
  const sets = entries.map(([key], i) => `${toSnake(key)} = $${i + 2}`);
  if (sets.length > 0 && TABLES_WITH_UPDATED_AT.has(table)) sets.push("updated_at = now()");

  const sql = sets.length
    ? `UPDATE ${table} SET ${sets.join(", ")} WHERE id = $1 RETURNING ${returning}`
    : `SELECT ${returning} FROM ${table} WHERE id = $1`;
  const { rows } = await db.query(sql, [id, ...entries.map(([, value]) => value)]);
  return (rows[0] as T | undefined) ?? null;
}

export const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
