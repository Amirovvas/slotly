"use client";

import { startOfWeek, format, addDays } from "date-fns";
import { useMemo, useState } from "react";
import { Button, ErrorState, LoadingRows, PageHeader } from "@/components/ui";
import { useAppointments } from "@/features/appointments/api";
import { DayCalendar, type CalendarEvent } from "@/features/dashboard/components/DayCalendar";
import { WithSpecialist } from "@/features/dashboard/components/SpecialistPage";
import { shiftDay, zonedDayRange } from "@/lib/dates";
import { todayInZone } from "@/lib/format";
import type { Specialist } from "@/types/api-models";
import styles from "../../dashboard.module.scss";

const colFmt = new Intl.DateTimeFormat("ru-RU", { weekday: "short", day: "numeric" });

function WeekCalendar({ specialist }: { specialist: Specialist }) {
  const tz = specialist.branch.timezone;
  const [weekStart, setWeekStart] = useState(() => format(startOfWeek(new Date(`${todayInZone(tz)}T00:00:00`), { weekStartsOn: 1 }), "yyyy-MM-dd"));
  const range = useMemo(() => zonedDayRange(weekStart, tz, 7), [weekStart, tz]);
  const list = useAppointments({ scope: "specialist", ...range, limit: 100 });

  const days = Array.from({ length: 7 }, (_, i) => shiftDay(weekStart, i));
  const events: CalendarEvent[] = (list.data?.items ?? [])
    .filter((a) => a.status !== "CANCELLED")
    .map((a) => ({
      id: a.id,
      columnId: a.local.day,
      startMinute: a.local.minute,
      durationMinutes: a.service.durationMinutes,
      title: a.customer.fullName,
      subtitle: a.service.name,
      status: a.status,
    }));

  const label = `${new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(`${days[0]}T00:00:00`))} – ${new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(`${days[6]}T00:00:00`))}`;

  return (
    <>
      <PageHeader
        title="Мой календарь"
        description={label}
        actions={
          <div className={styles.toolbarGroup}>
            <Button variant="secondary" size="md" iconLeft="chevronLeft" aria-label="Предыдущая неделя" onClick={() => setWeekStart((w) => shiftDay(w, -7))} />
            <Button
              variant="secondary"
              size="md"
              onClick={() => setWeekStart(format(startOfWeek(new Date(`${todayInZone(tz)}T00:00:00`), { weekStartsOn: 1 }), "yyyy-MM-dd"))}
            >
              Эта неделя
            </Button>
            <Button variant="secondary" size="md" iconLeft="chevronRight" aria-label="Следующая неделя" onClick={() => setWeekStart((w) => format(addDays(new Date(`${w}T00:00:00`), 7), "yyyy-MM-dd"))} />
          </div>
        }
      />
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.isPending ? (
        <LoadingRows rows={1} height={480} />
      ) : (
        <DayCalendar
          columns={days.map((d) => ({ id: d, label: colFmt.format(new Date(`${d}T00:00:00`)), sublabel: `${events.filter((e) => e.columnId === d).length} визит.` }))}
          events={events}
        />
      )}
    </>
  );
}

export default function SpecialistCalendarPage() {
  return (
    <div className={styles.page}>
      <WithSpecialist>{(s) => <WeekCalendar specialist={s} />}</WithSpecialist>
    </div>
  );
}
