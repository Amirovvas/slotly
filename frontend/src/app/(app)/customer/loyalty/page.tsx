import type { Metadata } from "next";
import { ClientOnly, LoadingRows, PageHeader } from "@/components/ui";
import { LoyaltyView } from "@/features/account/components/LoyaltyView";

export const metadata: Metadata = { title: "Бонусы" };

export default function LoyaltyPage() {
  return (
    <>
      <PageHeader title="Бонусная программа" description="Получайте баллы за визиты и оплачивайте ими следующие записи." />
      <ClientOnly fallback={<LoadingRows rows={3} height={140} />}>
        <LoyaltyView />
      </ClientOnly>
    </>
  );
}
