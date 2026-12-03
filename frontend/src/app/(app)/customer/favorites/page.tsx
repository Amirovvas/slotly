import type { Metadata } from "next";
import { ClientOnly, LoadingRows, PageHeader } from "@/components/ui";
import { FavoritesView } from "@/features/account/components/FavoritesView";

export const metadata: Metadata = { title: "Избранное" };

export default function FavoritesPage() {
  return (
    <>
      <PageHeader title="Избранное" description="Места, к которым вы хотите вернуться." />
      <ClientOnly fallback={<LoadingRows rows={3} height={140} />}>
        <FavoritesView />
      </ClientOnly>
    </>
  );
}
