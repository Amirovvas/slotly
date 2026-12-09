import type { Metadata } from "next";
import { Suspense } from "react";
import { DirectoryView } from "@/features/businesses/components/DirectoryView";

export const metadata: Metadata = { title: "Каталог мастеров" };

export default function SearchPage() {
  return (
    <Suspense>
      <DirectoryView />
    </Suspense>
  );
}
