"use client";

import { useMemo } from "react";
import { PageHeader } from "@/components/ui";
import { useAppointments } from "@/features/appointments/api";
import { useManagedBusiness } from "@/features/auth/hooks";
import { useBusiness } from "@/features/businesses/api";
import { zonedDayRange } from "@/lib/dates";
import { DEFAULT_TIMEZONE, formatDayLong, formatMoney, pluralize, todayInZone } from "@/lib/format";
import { AppointmentsTable } from "./AppointmentsTable";
import { BookingReadiness } from "./BookingReadiness";
import { StatCard, StatGrid } from "./StatCard";
import { TeamAvailability } from "./TeamAvailability";
import styles from "@/app/dashboard.module.scss";

export function OwnerOverview() {
  const { businessId, businessName } = useManagedBusiness();
  const business = useBusiness(businessId);
  const branch = business.data?.branches[0];
  const tz = branch?.timezone ?? DEFAULT_TIMEZONE;
  const range = useMemo(() => zonedDayRange(todayInZone(tz), tz), [tz]);

  const today = useAppointments({ scope: "business", businessId, ...range, order: "asc" }, !!businessId && !!business.data);
  const items = today.data?.items ?? [];

  const revenue = items.filter((a) => a.status === "COMPLETED").reduce((s, a) => s + Number(a.priceAtBooking), 0);
  const pending = items.filter((a) => a.status === "PENDING").length;
  const confirmed = items.filter((a) => a.status === "CONFIRMED").length;
  const cancelled = items.filter((a) => a.status === "CANCELLED" || a.status === "NO_SHOW").length;
  const currency = business.data?.currency;

  return (
    <div className={styles.page}>
      <PageHeader
        title={capitalize(formatDayLong(new Date()))}
        description={`${businessName ?? "Студия"}: ${items.length} ${pluralize(items.length, ["запись", "записи", "записей"])} на сегодня`}
      />

      {business.data && <BookingReadiness business={business.data} />}

      <StatGrid>
        <StatCard label="Записи" value={String(items.length)} hint={`${confirmed} подтверждены на сегодня`} icon="calendar" />
        <StatCard label="Выручка" value={formatMoney(revenue, currency)} hint="По завершённым визитам" icon="wallet" />
        <StatCard label="Ждут подтверждения" value={String(pending)} hint={pending ? "Подтвердите, чтобы клиент не волновался" : "Всё подтверждено"} icon="users" />
        <StatCard label="Отмены и неявки" value={String(cancelled)} hint="За сегодня" icon="clock" />
      </StatGrid>

      <div className={styles.split}>
        <AppointmentsTable
          title="Записи на сегодня"
          appointments={today.data?.items}
          isPending={today.isPending}
          error={today.error}
          onRetry={() => today.refetch()}
          calendarHref="/owner/calendar"
        />
        {businessId && branch && <TeamAvailability businessId={businessId} branchId={branch.id} timezone={tz} manageHref="/owner/team" />}
      </div>
    </div>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
