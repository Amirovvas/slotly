import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientOnly, LoadingRows } from "@/components/ui";
import { BookingFlow } from "@/features/booking/components/BookingFlow";

export const metadata: Metadata = { title: "Запись" };

async function Book({ params }: { params: PageProps<"/book/[slug]">["params"] }) {
  const { slug } = await params;
  return (
    <ClientOnly fallback={<LoadingRows rows={3} height={180} />}>
      <BookingFlow slug={slug} />
    </ClientOnly>
  );
}

export default function BookPage({ params }: PageProps<"/book/[slug]">) {
  // params + ?service= / ?startAt= / ?reschedule= are request data → render inside Suspense.
  return (
    <Suspense fallback={<LoadingRows rows={3} height={180} />}>
      <Book params={params} />
    </Suspense>
  );
}
