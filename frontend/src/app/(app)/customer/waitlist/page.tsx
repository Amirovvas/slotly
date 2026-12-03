import type { Metadata } from "next";
import { ClientOnly, LoadingRows, PageHeader } from "@/components/ui";
import { WaitlistView } from "@/features/account/components/WaitlistView";

export const metadata: Metadata = { title: "Лист ожидания" };

export default function CustomerWaitlistPage() {
  return (
    <>
      <PageHeader
        title="Лист ожидания"
        description="Когда освободится подходящее время, мы пришлём предложение на 30 минут. Запись не создаётся автоматически — её нужно подтвердить."
      />
      <ClientOnly fallback={<LoadingRows rows={3} height={140} />}>
        <WaitlistView />
      </ClientOnly>
    </>
  );
}
