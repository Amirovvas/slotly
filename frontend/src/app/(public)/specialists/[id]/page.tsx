import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingRows } from "@/components/ui";
import { SpecialistProfileView } from "@/features/businesses/components/SpecialistProfileView";

export const metadata: Metadata = { title: "Профиль мастера" };

async function Profile({ params }: { params: PageProps<"/specialists/[id]">["params"] }) {
  const { id } = await params;
  return <SpecialistProfileView id={id} />;
}

export default function SpecialistPage({ params }: PageProps<"/specialists/[id]">) {
  return (
    <Suspense fallback={<LoadingRows rows={2} height={160} />}>
      <Profile params={params} />
    </Suspense>
  );
}
