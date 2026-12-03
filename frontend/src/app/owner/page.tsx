import { ClientOnly, LoadingRows } from "@/components/ui";
import { OwnerOverview } from "@/features/dashboard/components/OwnerOverview";

export const metadata = { title: "Обзор" };

// The overview reads today's date at render time → browser only.
export default function OwnerOverviewPage() {
  return (
    <ClientOnly fallback={<LoadingRows rows={3} height={120} />}>
      <OwnerOverview />
    </ClientOnly>
  );
}
