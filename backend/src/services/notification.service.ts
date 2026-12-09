import { logger } from "../config/logger.js";
import { notificationRepository, type NewNotification } from "../repositories/notification.repository.js";
import type { Db } from "../types/db.js";
import { AppError } from "../utils/app-error.js";
import { paginated, toSkipTake, type Pagination } from "../utils/pagination.js";

export interface NotificationChannel {
  name: string;
  deliver(items: NewNotification[]): Promise<void>;
}

const channels: NotificationChannel[] = [];

export const notificationService = {
  registerChannel(channel: NotificationChannel) {
    channels.push(channel);
  },

  async notify(items: NewNotification[], db?: Db) {
    if (items.length === 0) return;
    await notificationRepository.createMany(items, db);
    for (const channel of channels) {
      channel.deliver(items).catch((err) => logger.warn({ err, channel: channel.name }, "Notification channel failed"));
    }
  },

  async list(userId: string, opts: Pagination & { unreadOnly: boolean }) {
    const { items, total, unread } = await notificationRepository.listForUser(userId, { unreadOnly: opts.unreadOnly, ...toSkipTake(opts) });
    return { ...paginated(items, total, opts), unread };
  },

  async markRead(userId: string, id: string) {
    const { count } = await notificationRepository.markRead(id, userId);
    if (count === 0) throw AppError.notFound("Notification not found");
  },

  async markAllRead(userId: string) {
    const { count } = await notificationRepository.markAllRead(userId);
    return { updated: count };
  },
};
