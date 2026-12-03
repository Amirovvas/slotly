"use client";

import { useMemo, useState } from "react";
import { Card, EmptyState, ErrorState, LoadingRows, Select } from "@/components/ui";
import { useAppointments } from "@/features/appointments/api";
import { shiftDay, zonedDayRange } from "@/lib/dates";
import { DEFAULT_TIMEZONE, formatMoney, todayInZone } from "@/lib/format";
import type { BusinessDetail } from "@/types/api-models";
import { BarChart, RankedBars } from "./BarChart";
import { StatCard, StatGrid } from "./StatCard";
import styles from "@/app/dashboard.module.scss";

const weekdayShort = new Intl.DateTimeFormat("ru-RU", { weekday: "short", day: "numeric" });

/** Analytics computed from the appointments API (dedicated aggregate endpoints can replace this later). */
export function ReportsView({ business }: { business: BusinessDetail }) {
  const tz = business.branches[0]?.timezone ?? DEFAULT_TIMEZONE;
  const [days, setDays] = useState(7);
  const start = shiftDay(todayInZone(tz), -(days - 1));
  const range = useMemo(() => zonedDayRange(start, tz, days), [start, tz, days]);
  const list = useAppointments({ scope: "business", businessId: business.id, ...range, limit: 100 });
  const items = list.data?.items ?? [];

  const completed = items.filter((a) => a.status === "COMPLETED");
  const revenue = completed.reduce((s, a) => s + Number(a.priceAtBooking), 0);
  const noShows = items.filter((a) => a.status === "NO_SHOW").length;
  const cancelled = items.filter((a) => a.status === "CANCELLED").length;

  const byDay = Array.from({ length: days }, (_, i) => {
    const day = shiftDay(start, i);
    const value = completed.filter((a) => a.local.day === day).reduce((s, a) => s + Number(a.priceAtBooking), 0);
    return { label: weekdayShort.format(new Date(`${day}T00:00:00`)), value };
  });

  const counts = new Map<string, number>();
  items.filter((a) => a.status !== "CANCELLED").forEach((a) => counts.set(a.service.name, (counts.get(a.service.name) ?? 0) + 1));
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value }));

  const short = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)} тыс` : formatMoney(v, business.currency));

  return (
    <>
      <div className={styles.toolbar}>
        <p className={styles.muted}>Данные по записям во всех филиалах.</p>
        <Select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Период">
          <option value={7}>7 дней</option>
          <option value={14}>14 дней</option>
          <option value={30}>30 дней</option>
        </Select>
      </div>
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.isPending ? (
        <LoadingRows rows={2} height={200} />
      ) : (
        <>
          <StatGrid>
            <StatCard label={`Выручка за ${days} дн.`} value={formatMoney(revenue, business.currency)} hint="По завершённым визитам" icon="wallet" />
            <StatCard label="Визитов" value={String(completed.length)} hint={completed.length ? `Средний чек ${formatMoney(revenue / completed.length, business.currency)}` : "Пока нет"} icon="calendar" />
            <StatCard label="Отмены" value={String(cancelled)} hint="Отменённые записи" icon="close" />
            <StatCard label="Неявки" value={String(noShows)} hint="Клиент не пришёл" icon="alert" />
          </StatGrid>
          {items.length === 0 ? (
            <EmptyState icon="chart" title="Пока нет данных" description="Графики появятся после первых записей." />
          ) : (
            <div className={styles.split}>
              <Card padding="lg">
                <h2 className={styles.cardTitle}>Выручка по дням</h2>
                <p className={styles.muted}>Завершённые визиты, {business.currency}</p>
                <BarChart data={byDay} format={short} label={`Выручка по дням за ${days} дней`} />
              </Card>
              <Card padding="lg">
                <h2 className={styles.cardTitle}>Популярные услуги</h2>
                <p className={styles.muted}>Число записей</p>
                {top.length ? <RankedBars data={top} format={(v) => String(v)} /> : <p className={styles.muted}>Нет данных</p>}
              </Card>
            </div>
          )}
        </>
      )}
    </>
  );
}
