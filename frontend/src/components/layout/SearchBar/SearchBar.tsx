"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui";
import styles from "./SearchBar.module.scss";

interface SearchBarProps {
  defaultQuery?: string;
  defaultCity?: string;
  defaultDate?: string;
  className?: string;
}

/** Figma "Search appointments" bar: query · city · date · [Найти] */
export function SearchBar({ defaultQuery = "", defaultCity = "Бишкек", defaultDate = "Дата", className }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(defaultQuery);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    router.push(`/search${params.size ? `?${params}` : ""}`);
  };

  return (
    <form className={clsx(styles.bar, className)} onSubmit={onSubmit} role="search">
      <label className={clsx(styles.segment, styles.query)}>
        <Icon name="search" size={20} className={styles.icon} />
        <input
          className={styles.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Услуга или салон"
          aria-label="Услуга или салон"
        />
      </label>
      <span className={styles.divider} aria-hidden="true" />
      <button type="button" className={clsx(styles.segment, styles.city)}>
        <Icon name="pin" size={20} className={styles.icon} />
        <span>{defaultCity}</span>
      </button>
      <span className={styles.divider} aria-hidden="true" />
      <button type="button" className={clsx(styles.segment, styles.date)}>
        <Icon name="calendar" size={20} className={styles.icon} />
        <span>{defaultDate}</span>
      </button>
      <button type="submit" className={styles.submit}>
        <span className={styles.submitText}>Найти</span>
        <Icon name="search" size={18} className={styles.submitIcon} />
      </button>
    </form>
  );
}
