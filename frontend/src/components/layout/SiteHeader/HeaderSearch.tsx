"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { SearchBar } from "../SearchBar/SearchBar";

/** Header search — hidden on the home page, where the search is the hero. Mirrors the current /search filters. */
export function HeaderSearch({ className, wrapperClassName }: { className?: string; wrapperClassName?: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  if (pathname === "/") return null;
  const onSearch = pathname === "/search";
  // Tablet/phone header (wrapperClassName): the catalog shows its own full bar, so none here.
  if (wrapperClassName && onSearch) return null;
  const bar = (
    <SearchBar
      // Re-initialise the fields when the URL filters change.
      key={onSearch ? params.toString() : "default"}
      className={className}
      compact={Boolean(wrapperClassName)}
      defaultQuery={onSearch ? (params.get("q") ?? "") : ""}
      defaultCity={onSearch ? (params.get("city") ?? "") : ""}
      defaultDate={onSearch ? (params.get("date") ?? "") : ""}
    />
  );
  return wrapperClassName ? <div className={wrapperClassName}>{bar}</div> : bar;
}
