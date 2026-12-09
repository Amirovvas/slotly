import { ClientOnly, LoadingRows } from "@/components/ui";
import { OwnerOverview } from "@/features/dashboard/components/OwnerOverview";

export const metadata = { title: "Обзор" };

export default function OwnerOverviewPage() {
  return (
    <ClientOnly fallback={<LoadingRows rows={3} height={120} />}>
      <OwnerOverview />
    </ClientOnly>
  );
}
