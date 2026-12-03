"use client";

import { Card, ErrorState, LoadingRows, PageHeader } from "@/components/ui";
import { useSpecialistHours, useSpecialistMutations } from "@/features/businesses/api";
import { WithSpecialist } from "@/features/dashboard/components/SpecialistPage";
import { WeeklyHoursEditor } from "@/features/dashboard/components/WeeklyHoursEditor";
import type { Specialist } from "@/types/api-models";
import styles from "../../dashboard.module.scss";

function Hours({ specialist }: { specialist: Specialist }) {
  const hours = useSpecialistHours(specialist.id);
  const { saveHours } = useSpecialistMutations(specialist.id);
  if (hours.isError) return <ErrorState error={hours.error} onRetry={() => hours.refetch()} />;
  if (hours.isPending) return <LoadingRows rows={4} height={56} />;
  return (
    <Card padding="lg">
      <WeeklyHoursEditor key={specialist.id} initial={hours.data} saving={saveHours.isPending} error={saveHours.error} saved={saveHours.isSuccess} onSave={(days) => saveHours.mutate(days)} />
    </Card>
  );
}

export default function WorkingHoursPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Рабочие часы"
        description="Клиенты видят свободное время только внутри ваших часов и часов работы филиала. Если часы не заданы — используются часы филиала."
      />
      <WithSpecialist>{(s) => <Hours specialist={s} />}</WithSpecialist>
    </div>
  );
}
