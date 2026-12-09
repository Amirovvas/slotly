import { pool } from "../config/db.js";
import type { Db } from "../types/db.js";

export interface StoredImage {
  mimeType: string;
  size: number;
  data: Buffer;
}

export const imageRepository = {
  async create(input: { ownerId: string; mimeType: string; data: Buffer }, db: Db = pool) {
    const { rows } = await db.query<{ id: string }>(
      `INSERT INTO images (owner_id, mime_type, size, data) VALUES ($1, $2, $3, $4) RETURNING id`,
      [input.ownerId, input.mimeType, input.data.length, input.data],
    );
    return rows[0]!.id;
  },

  async findById(id: string, db: Db = pool) {
    const { rows } = await db.query<StoredImage>(
      `SELECT mime_type AS "mimeType", size, data FROM images WHERE id = $1`,
      [id],
    );
    return rows[0] ?? null;
  },

  async remove(id: string, db: Db = pool) {
    await db.query(`DELETE FROM images WHERE id = $1`, [id]);
  },
};
