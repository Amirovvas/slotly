import type { Metadata } from "next";
import { Button, ClientOnly, LoadingRows, PageHeader } from "@/components/ui";
import { CustomerAppointmentsList } from "@/features/appointments/components/CustomerAppointmentsList";

export const metadata: Metadata = { title: "Мои записи" };

export default function CustomerAppointmentsPage() {
  return (
    <>
      <PageHeader
        title="Предстоящие записи"
        description="Перенос и отмена доступны до окна отмены студии."
        actions={
          <Button href="/search" iconLeft="plus" size="md">
            Новая запись
          </Button>
        }
      />
      <ClientOnly fallback={<LoadingRows rows={3} height={140} />}>
        <CustomerAppointmentsList mode="upcoming" />
      </ClientOnly>
    </>
  );
}
