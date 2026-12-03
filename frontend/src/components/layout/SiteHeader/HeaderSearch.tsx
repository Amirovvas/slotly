"use client";

import { usePathname } from "next/navigation";
import { SearchBar } from "../SearchBar/SearchBar";

/** Header search — hidden on the home page, where the search is the hero. */
export function HeaderSearch({ className, wrapperClassName }: { className?: string; wrapperClassName?: string }) {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return wrapperClassName ? (
    <div className={wrapperClassName}>
      <SearchBar className={className} />
    </div>
  ) : (
    <SearchBar className={className} />
  );
}
