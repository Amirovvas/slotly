import { prisma } from "../config/prisma.js";
import type { NotificationType } from "../generated/prisma/client.js";
import type { Db } from "../types/db.js";

export interface NewNotification {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntityId?: string;
}

export const notificationRepository = {
  createMany: (items: NewNotification[], db: Db = prisma) => db.notification.createMany({ data: items }),

  async listForUser(userId: string, opts: { unreadOnly: boolean; skip: number; take: number }, db: Db = prisma) {
    const where = { userId, ...(opts.unreadOnly && { isRead: false }) };
    const [items, total, unread] = await Promise.all([
      db.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: opts.skip, take: opts.take }),
      db.notification.count({ where }),
      db.notification.count({ where: { userId, isRead: false } }),
    ]);
    return { items, total, unread };
  },

  /** Scoped by userId → a user can only mark their own notifications. */
  markRead: (id: string, userId: string, db: Db = prisma) =>
    db.notification.updateMany({ where: { id, userId }, data: { isRead: true } }),

  markAllRead: (userId: string, db: Db = prisma) =>
    db.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } }),
};
