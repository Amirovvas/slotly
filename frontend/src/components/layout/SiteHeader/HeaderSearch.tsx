"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { SearchBar } from "../SearchBar/SearchBar";

export function HeaderSearch({ className, wrapperClassName }: { className?: string; wrapperClassName?: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  if (pathname === "/") return null;
  const onSearch = pathname === "/search";
  if (wrapperClassName && onSearch) return null;
  const bar = (
    <SearchBar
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
