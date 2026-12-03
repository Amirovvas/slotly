import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingRows } from "@/components/ui";
import { BusinessProfileView } from "@/features/businesses/components/BusinessProfileView";

export const metadata: Metadata = { title: "Профиль студии" };

async function Profile({ params }: { params: PageProps<"/businesses/[slug]">["params"] }) {
  const { slug } = await params;
  return <BusinessProfileView slug={slug} />;
}

export default function BusinessPage({ params }: PageProps<"/businesses/[slug]">) {
  return (
    <Suspense fallback={<LoadingRows rows={3} height={200} />}>
      <Profile params={params} />
    </Suspense>
  );
}
