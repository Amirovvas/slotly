import type { Metadata } from "next";
import { ClientOnly, LoadingRows, PageHeader } from "@/components/ui";
import { ProfileView } from "@/features/account/components/ProfileView";

export const metadata: Metadata = { title: "Профиль" };

export default function CustomerProfilePage() {
  return (
    <>
      <PageHeader title="Профиль" description="Контактные данные видны только студиям, в которые вы записались." />
      <ClientOnly fallback={<LoadingRows rows={3} height={140} />}>
        <ProfileView />
      </ClientOnly>
    </>
  );
}
