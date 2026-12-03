"use client";

import { useMemo } from "react";
import { Button, PageHeader } from "@/components/ui";
import { useAppointments } from "@/features/appointments/api";
import { isActiveStatus } from "@/features/appointments/status";
import { useAvailability } from "@/features/businesses/api";
import { tomorrowIn, zonedDayRange } from "@/lib/dates";
import { formatDayLong, pluralize, todayInZone } from "@/lib/format";
import type { Specialist } from "@/types/api-models";
import { AppointmentsTable } from "./AppointmentsTable";
import { NextClientCard } from "./NextClientCard";
import { StatCard, StatGrid } from "./StatCard";
import styles from "@/app/dashboard.module.scss";

export function SpecialistOverview({ specialist }: { specialist: Specialist }) {
  const tz = specialist.branch.timezone;
  const range = useMemo(() => zonedDayRange(todayInZone(tz), tz), [tz]);
  const today = useAppointments({ scope: "specialist", ...range, order: "asc" });
  const items = today.data?.items ?? [];
  const tomorrow = useAvailability({ branchId: specialist.branch.id, serviceId: specialist.serviceIds[0], specialistId: specialist.id, date: tomorrowIn(tz) });

  const next = items.find((a) => isActiveStatus(a.status) && new Date(a.endAt) > new Date());
  const done = items.filter((a) => a.status === "COMPLETED").length;
  const freeTomorrow = tomorrow.data?.specialists[0]?.slots.length ?? 0;

  return (
    <div className={styles.page}>
      <PageHeader
        title={capitalize(formatDayLong(new Date()))}
        description={items.length ? `${items.length} ${pluralize(items.length, ["визит", "визита", "визитов"])} в расписании` : "Визитов сегодня нет"}
        actions={
          <Button href="/specialist/days-off" variant="secondary" size="md" iconLeft="sun">
            Взять выходной
          </Button>
        }
      />
      <StatGrid>
        <StatCard label="Визиты сегодня" value={String(items.length)} hint={`${done} завершено`} icon="calendar" />
        <StatCard label="Свободно завтра" value={String(freeTomorrow)} hint="Окон для записи" icon="clock" />
        <StatCard label="Услуг" value={String(specialist.serviceIds.length)} hint="Назначены владельцем" icon="scissors" />
        <StatCard label="Филиал" value={specialist.branch.name} hint={tz} icon="building" />
      </StatGrid>
      <div className={styles.split}>
        <AppointmentsTable
          title="Мои записи на сегодня"
          appointments={today.data?.items}
          isPending={today.isPending}
          error={today.error}
          onRetry={() => today.refetch()}
          calendarHref="/specialist/calendar"
          showSpecialist={false}
        />
        <NextClientCard appointment={next} />
      </div>
    </div>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
