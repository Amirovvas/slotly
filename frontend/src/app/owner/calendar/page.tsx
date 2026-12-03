"use client";

import { useMemo, useState } from "react";
import { Button, EmptyState, ErrorState, LoadingRows, PageHeader } from "@/components/ui";
import { useAppointments } from "@/features/appointments/api";
import { useSpecialists } from "@/features/businesses/api";
import { DayCalendar, type CalendarEvent } from "@/features/dashboard/components/DayCalendar";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import { shiftDay, zonedDayRange } from "@/lib/dates";
import { capitalize, formatDuration, todayInZone } from "@/lib/format";
import type { BusinessDetail } from "@/types/api-models";
import styles from "../../dashboard.module.scss";

function OwnerCalendar({ business }: { business: BusinessDetail }) {
  const branch = business.branches[0]!;
  const tz = branch.timezone;
  const [day, setDay] = useState(() => todayInZone(tz));
  const range = useMemo(() => zonedDayRange(day, tz), [day, tz]);

  const team = useSpecialists(business.id, { branchId: branch.id });
  const list = useAppointments({ scope: "business", businessId: business.id, ...range, limit: 100 });

  const events: CalendarEvent[] = (list.data?.items ?? [])
    .filter((a) => a.status !== "CANCELLED")
    .map((a) => ({
      id: a.id,
      columnId: a.specialist.id,
      startMinute: a.local.minute,
      durationMinutes: a.service.durationMinutes,
      title: a.customer.fullName,
      subtitle: `${a.service.name}, ${formatDuration(a.service.durationMinutes)}`,
      status: a.status,
    }));

  const label = capitalize(new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${day}T00:00:00`)));

  return (
    <>
      <PageHeader
        title="Календарь"
        description={`${label}, филиал «${branch.name}»`}
        actions={
          <div className={styles.toolbarGroup}>
            <Button variant="secondary" size="md" iconLeft="chevronLeft" aria-label="Предыдущий день" onClick={() => setDay((d) => shiftDay(d, -1))} />
            <Button variant="secondary" size="md" onClick={() => setDay(todayInZone(tz))}>
              Сегодня
            </Button>
            <Button variant="secondary" size="md" iconLeft="chevronRight" aria-label="Следующий день" onClick={() => setDay((d) => shiftDay(d, 1))} />
          </div>
        }
      />
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : team.isPending || list.isPending ? (
        <LoadingRows rows={1} height={480} />
      ) : (team.data ?? []).length === 0 ? (
        <EmptyState icon="users" title="Добавьте мастеров" description="Календарь строится по колонкам мастеров филиала." action={<Button href="/owner/team">Команда</Button>} />
      ) : (
        <DayCalendar
          columns={team.data!.map((s) => ({ id: s.id, label: s.fullName, sublabel: s.position, avatarUrl: s.avatarUrl, showAvatar: true }))}
          events={events}
        />
      )}
    </>
  );
}

export default function OwnerCalendarPage() {
  return (
    <div className={styles.page}>
      <WithBusiness>{(b) => <OwnerCalendar business={b} />}</WithBusiness>
    </div>
  );
}
