"use client";

import { PageHeader } from "@/components/ui";
import { AppointmentsManager } from "@/features/dashboard/components/AppointmentsManager";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import styles from "../../dashboard.module.scss";
import { DEFAULT_TIMEZONE } from "@/lib/format";

export default function OwnerAppointmentsPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Записи"
        description="Все визиты студии. Запись сначала ожидает подтверждения, после визита её отмечают завершённой или неявкой."
      />
      <WithBusiness>
        {(b) => <AppointmentsManager scope="business" businessId={b.id} timezone={b.branches[0]?.timezone ?? DEFAULT_TIMEZONE} calendarHref="/owner/calendar" />}
      </WithBusiness>
    </div>
  );
}
