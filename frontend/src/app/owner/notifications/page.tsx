import { PageHeader } from "@/components/ui";
import { NotificationsList } from "@/features/notifications/components/NotificationsList";
import styles from "../../dashboard.module.scss";

export const metadata = { title: "Уведомления" };

export default function OwnerNotificationsPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Уведомления" description="Новые записи, отмены и отзывы." />
      <NotificationsList />
    </div>
  );
}
