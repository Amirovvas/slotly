"use client";

import { useMemo, useState } from "react";
import { Input, Select, Tabs } from "@/components/ui";
import { useAppointments, type AppointmentsParams } from "@/features/appointments/api";
import { shiftDay, zonedDayRange } from "@/lib/dates";
import { todayInZone } from "@/lib/format";
import type { AppointmentStatus } from "@/types/api-models";
import { AppointmentsTable } from "./AppointmentsTable";
import styles from "@/app/dashboard.module.scss";

const statusTabs: { value: AppointmentStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "Все" },
  { value: "PENDING", label: "Ожидают" },
  { value: "CONFIRMED", label: "Подтверждены" },
  { value: "COMPLETED", label: "Завершены" },
  { value: "CANCELLED", label: "Отменены" },
  { value: "NO_SHOW", label: "Неявки" },
];

const periods = {
  today: { label: "Сегодня", offset: 0, days: 1 },
  tomorrow: { label: "Завтра", offset: 1, days: 1 },
  week: { label: "7 дней", offset: 0, days: 7 },
  month: { label: "30 дней", offset: 0, days: 30 },
} as const;

interface Props {
  scope: "business" | "specialist";
  businessId?: string;
  timezone: string;
  calendarHref: string;
}

/** Appointments page: period + status tabs + search over the scoped API list. */
export function AppointmentsManager({ scope, businessId, timezone, calendarHref }: Props) {
  const [status, setStatus] = useState<string>("ALL");
  const [period, setPeriod] = useState<keyof typeof periods>("week");
  const [query, setQuery] = useState("");

  const range = useMemo(() => {
    const p = periods[period];
    return zonedDayRange(shiftDay(todayInZone(timezone), p.offset), timezone, p.days);
  }, [period, timezone]);

  const params: AppointmentsParams = { scope, businessId, ...range, order: "asc", limit: 100 };
  const list = useAppointments(params, scope === "specialist" || !!businessId);
  const all = list.data?.items ?? [];

  const filtered = all
    .filter((a) => status === "ALL" || a.status === status)
    .filter((a) => !query || `${a.customer.fullName} ${a.service.name} ${a.customer.phone ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <div className={styles.toolbar}>
        <Tabs
          items={statusTabs.map((t) => ({ ...t, count: t.value === "ALL" ? all.length : all.filter((a) => a.status === t.value).length }))}
          value={status}
          onChange={setStatus}
        />
        <div className={styles.toolbarGroup}>
          <Select value={period} onChange={(e) => setPeriod(e.target.value as keyof typeof periods)} aria-label="Период">
            {Object.entries(periods).map(([value, p]) => (
              <option key={value} value={value}>
                {p.label}
              </option>
            ))}
          </Select>
          <Input icon="search" placeholder="Клиент или услуга" value={query} onChange={(e) => setQuery(e.target.value)} className={styles.search} aria-label="Поиск" />
        </div>
      </div>
      <AppointmentsTable
        title={periods[period].label}
        appointments={list.data ? filtered : undefined}
        isPending={list.isPending}
        error={list.error}
        onRetry={() => list.refetch()}
        calendarHref={calendarHref}
        showSpecialist={scope === "business"}
        showDate={periods[period].days > 1}
      />
    </>
  );
}
