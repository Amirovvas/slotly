"use client";

import clsx from "clsx";
import { Button, Card, EmptyState, ErrorState, Icon, LoadingRows, type IconName } from "@/components/ui";
import { useNotificationMutations, useNotifications } from "@/features/account/api";
import { formatDateTimeInZone } from "@/lib/format";
import styles from "./NotificationsList.module.scss";

const iconByType: Record<string, IconName> = {
  APPOINTMENT_CREATED: "calendar",
  APPOINTMENT_CONFIRMED: "checkCircle",
  APPOINTMENT_REMINDER: "bell",
  APPOINTMENT_CANCELLED: "close",
  APPOINTMENT_RESCHEDULED: "refresh",
  WAITLIST_SLOT_AVAILABLE: "clipboard",
  NEW_REVIEW: "message",
};

/** In-app notifications of the current user (GET /notifications). */
export function NotificationsList() {
  const query = useNotifications();
  const { markRead, markAllRead } = useNotificationMutations();

  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (query.isPending) return <LoadingRows rows={4} height={72} />;

  const { items, unread } = query.data;

  return (
    <Card padding="none">
      <div className={styles.head}>
        <p className={styles.count}>{unread > 0 ? `Непрочитанных: ${unread}` : "Все уведомления прочитаны"}</p>
        <Button variant="link" onClick={() => markAllRead.mutate()} disabled={unread === 0 || markAllRead.isPending}>
          Прочитать все
        </Button>
      </div>
      {items.length === 0 ? (
        <EmptyState icon="bell" title="Уведомлений нет" description="Здесь появятся напоминания о записях и отзывах." />
      ) : (
        <ul>
          {items.map((n) => (
            <li key={n.id} className={clsx(styles.item, !n.isRead && styles.unread)}>
              <span className={styles.icon}>
                <Icon name={iconByType[n.type] ?? "bell"} size={18} />
              </span>
              <div className={styles.text}>
                <p className={styles.title}>{n.title}</p>
                <p className={styles.message}>{n.message}</p>
                <p className={styles.time}>{formatDateTimeInZone(n.createdAt)}</p>
              </div>
              {!n.isRead && (
                <button type="button" className={styles.read} onClick={() => markRead.mutate(n.id)} aria-label="Отметить прочитанным">
                  <span className={styles.dot} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
