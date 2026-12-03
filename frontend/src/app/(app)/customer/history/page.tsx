import type { Metadata } from "next";
import { ClientOnly, LoadingRows, PageHeader } from "@/components/ui";
import { CustomerAppointmentsList } from "@/features/appointments/components/CustomerAppointmentsList";

export const metadata: Metadata = { title: "История записей" };

export default function CustomerHistoryPage() {
  return (
    <>
      <PageHeader title="История визитов" description="Оставляйте отзывы о завершённых визитах и записывайтесь снова в пару кликов." />
      <ClientOnly fallback={<LoadingRows rows={3} height={140} />}>
        <CustomerAppointmentsList mode="past" />
      </ClientOnly>
    </>
  );
}
