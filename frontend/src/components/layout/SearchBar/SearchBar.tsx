"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui";
import { useCities } from "@/features/businesses/api";
import { todayInZone } from "@/lib/format";
import styles from "./SearchBar.module.scss";

interface SearchBarProps {
  defaultQuery?: string;
  /** City name as returned by GET /cities; empty = all cities. */
  defaultCity?: string;
  /** YYYY-MM-DD; empty = any day (the catalog then shows tomorrow). */
  defaultDate?: string;
  className?: string;
  /** Sticky-header variant: below desktop only the query field (city/date stay as given). */
  compact?: boolean;
}

/** Search bar: query · city · date · [Найти] → /search?q=&city=&date= */
export function SearchBar({ defaultQuery = "", defaultCity = "", defaultDate = "", className, compact = false }: SearchBarProps) {
  const router = useRouter();
  const cities = useCities();
  const [query, setQuery] = useState(defaultQuery);
  const [city, setCity] = useState(defaultCity);
  const [date, setDate] = useState(defaultDate);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city) params.set("city", city);
    if (date) params.set("date", date);
    router.push(`/search${params.size ? `?${params}` : ""}`);
  };

  // Keep a city from the URL selectable even before/without the city list.
  const cityOptions = [...new Set([...(cities.data ?? []), ...(city ? [city] : [])])];

  return (
    <form className={clsx(styles.bar, compact && styles.compact, className)} onSubmit={onSubmit} role="search">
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
      <label className={clsx(styles.segment, styles.city)}>
        <Icon name="pin" size={20} className={styles.icon} />
        <select className={styles.select} value={city} onChange={(e) => setCity(e.target.value)} aria-label="Город">
          <option value="">Все города</option>
          {cityOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <span className={styles.divider} aria-hidden="true" />
      <label className={clsx(styles.segment, styles.date)}>
        <Icon name="calendar" size={20} className={styles.icon} />
        <input
          type="date"
          className={clsx(styles.dateInput, !date && styles.empty)}
          value={date}
          // Set on focus, not during render: reading "today" while prerendering is not allowed.
          onFocus={(e) => (e.currentTarget.min = todayInZone(Intl.DateTimeFormat().resolvedOptions().timeZone))}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Дата"
        />
      </label>
      <button type="submit" className={styles.submit}>
        <span className={styles.submitText}>Найти</span>
        <Icon name="search" size={18} className={styles.submitIcon} />
      </button>
    </form>
  );
}
