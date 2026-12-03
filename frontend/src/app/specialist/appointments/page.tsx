"use client";

import { PageHeader } from "@/components/ui";
import { AppointmentsManager } from "@/features/dashboard/components/AppointmentsManager";
import { WithSpecialist } from "@/features/dashboard/components/SpecialistPage";
import styles from "../../dashboard.module.scss";

export default function SpecialistAppointmentsPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Мои записи" description="Только визиты, назначенные вам. Отмечайте завершение и неявки после визита." />
      <WithSpecialist>{(s) => <AppointmentsManager scope="specialist" timezone={s.branch.timezone} calendarHref="/specialist/calendar" />}</WithSpecialist>
    </div>
  );
}
