"use client";

import { PageHeader } from "@/components/ui";
import { ScheduleExceptionsPanel } from "@/features/dashboard/components/ScheduleExceptionsPanel";
import { WithSpecialist } from "@/features/dashboard/components/SpecialistPage";
import styles from "../../dashboard.module.scss";

export default function BreaksPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Перерывы" description="На время перерыва запись к вам недоступна." />
      <WithSpecialist>{(s) => <ScheduleExceptionsPanel kind="breaks" specialist={s} />}</WithSpecialist>
    </div>
  );
}
