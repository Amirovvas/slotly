import { pool } from "../config/db.js";
import type { Db } from "../types/db.js";
import { cols, type Notification, type NotificationType } from "../types/models.js";

export interface NewNotification {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntityId?: string;
}

export const notificationRepository = {
  async createMany(items: NewNotification[], db: Db = pool) {
    await db.query(
      `INSERT INTO notifications (user_id, type, title, message, related_entity_id)
       SELECT * FROM unnest($1::uuid[], $2::"NotificationType"[], $3::text[], $4::text[], $5::uuid[])`,
      [
        items.map((n) => n.userId),
        items.map((n) => n.type),
        items.map((n) => n.title),
        items.map((n) => n.message),
        items.map((n) => n.relatedEntityId ?? null),
      ],
    );
  },

  async listForUser(userId: string, opts: { unreadOnly: boolean; skip: number; take: number }, db: Db = pool) {
    const where = `WHERE user_id = $1 ${opts.unreadOnly ? "AND NOT is_read" : ""}`;
    const [page, counts] = await Promise.all([
      db.query<Notification>(
        `SELECT ${cols.notification()} FROM notifications ${where} ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
        [userId, opts.take, opts.skip],
      ),
      db.query<{ total: number; unread: number }>(
        `SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT is_read)::int AS unread
         FROM notifications WHERE user_id = $1`,
        [userId],
      ),
    ]);
    const { total, unread } = counts.rows[0]!;
    return { items: page.rows, total: opts.unreadOnly ? unread : total, unread };
  },

  async markRead(id: string, userId: string, db: Db = pool) {
    const { rowCount } = await db.query(`UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2`, [id, userId]);
    return { count: rowCount ?? 0 };
  },

  async markAllRead(userId: string, db: Db = pool) {
    const { rowCount } = await db.query(`UPDATE notifications SET is_read = true WHERE user_id = $1 AND NOT is_read`, [userId]);
    return { count: rowCount ?? 0 };
  },
};
