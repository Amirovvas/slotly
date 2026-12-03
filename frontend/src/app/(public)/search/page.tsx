import type { Metadata } from "next";
import { Suspense } from "react";
import { DirectoryView } from "@/features/businesses/components/DirectoryView";

export const metadata: Metadata = { title: "Каталог мастеров" };

export default function SearchPage() {
  return (
    // DirectoryView reads ?q= / ?category= on the client → needs a Suspense boundary.
    <Suspense>
      <DirectoryView />
    </Suspense>
  );
}
