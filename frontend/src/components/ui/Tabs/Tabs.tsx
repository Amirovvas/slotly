"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Tabs.module.scss";

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Button tabs controlled by local state. */
export function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <div className={clsx(styles.tabs, className)} role="tablist">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={item.value === value}
          className={clsx(styles.tab, item.value === value && styles.active)}
          onClick={() => onChange(item.value)}
        >
          {item.label}
          {item.count !== undefined && <span className={styles.count}>{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Route-based tabs (each tab is a page). */
export function LinkTabs({ items, className }: { items: { href: string; label: string }[]; className?: string }) {
  const pathname = usePathname();

  return (
    <nav className={clsx(styles.tabs, className)}>
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(styles.tab, active && styles.active)}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
