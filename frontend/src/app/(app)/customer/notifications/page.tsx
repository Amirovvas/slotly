import type { Metadata } from "next";
import { ClientOnly, LoadingRows, PageHeader } from "@/components/ui";
import { NotificationsList } from "@/features/notifications/components/NotificationsList";

export const metadata: Metadata = { title: "Уведомления" };

export default function CustomerNotificationsPage() {
  return (
    <>
      <PageHeader title="Уведомления" description="Напоминания о визитах и предложения из листа ожидания." />
      <ClientOnly fallback={<LoadingRows rows={3} height={140} />}>
        <NotificationsList />
      </ClientOnly>
    </>
  );
}
