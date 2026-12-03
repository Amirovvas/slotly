"use client";

import { PageHeader } from "@/components/ui";
import { ScheduleExceptionsPanel } from "@/features/dashboard/components/ScheduleExceptionsPanel";
import { WithSpecialist } from "@/features/dashboard/components/SpecialistPage";
import styles from "../../dashboard.module.scss";

export default function DaysOffPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Выходные и особые дни" description="Отпуска, праздники и дни с изменённым графиком." />
      <WithSpecialist>{(s) => <ScheduleExceptionsPanel kind="days-off" specialist={s} />}</WithSpecialist>
    </div>
  );
}
