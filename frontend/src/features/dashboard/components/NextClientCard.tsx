"use client";

import { Avatar, Badge, Button, Card, EmptyState, InlineError } from "@/components/ui";
import { useAppointmentMutations } from "@/features/appointments/api";
import { appointmentStatusMeta } from "@/features/appointments/status";
import { formatDuration, formatTimeInZone } from "@/lib/format";
import type { Appointment } from "@/types/api-models";
import styles from "./NextClientCard.module.scss";

/** Specialist: the next visit with the status transitions allowed by the backend. */
export function NextClientCard({ appointment: a }: { appointment: Appointment | undefined }) {
  const { updateStatus } = useAppointmentMutations();

  if (!a) {
    return (
      <Card padding="lg">
        <EmptyState icon="sun" title="Сегодня больше визитов нет" description="Хорошего отдыха!" />
      </Card>
    );
  }

  const meta = appointmentStatusMeta[a.status];
  const started = new Date(a.startAt) <= new Date();
  const busy = updateStatus.isPending;

  return (
    <Card padding="lg" className={styles.card}>
      <div className={styles.head}>
        <p className={styles.eyebrow}>Следующий клиент в {formatTimeInZone(a.startAt, a.branch.timezone)}</p>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>
      <div className={styles.client}>
        <Avatar name={a.customer.fullName} size={48} />
        <div>
          <p className={styles.name}>{a.customer.fullName}</p>
          <p className={styles.sub}>{a.customer.phone ?? a.customer.email}</p>
        </div>
      </div>
      <div className={styles.service}>
        <p className={styles.serviceName}>{a.service.name}</p>
        <p className={styles.sub}>
          {formatDuration(a.service.durationMinutes)}, {a.branch.name}
        </p>
      </div>
      {a.notes && <p className={styles.note}>«{a.notes}»</p>}
      <InlineError error={updateStatus.error} />
      <div className={styles.actions}>
        {a.status === "PENDING" && (
          <Button size="md" loading={busy} onClick={() => updateStatus.mutate({ id: a.id, status: "CONFIRMED" })}>
            Подтвердить
          </Button>
        )}
        {a.status === "CONFIRMED" && started && (
          <>
            <Button size="md" loading={busy} onClick={() => updateStatus.mutate({ id: a.id, status: "COMPLETED" })}>
              Визит состоялся
            </Button>
            <Button size="md" variant="danger" disabled={busy} onClick={() => updateStatus.mutate({ id: a.id, status: "NO_SHOW" })}>
              Неявка
            </Button>
          </>
        )}
        {a.status === "CONFIRMED" && !started && <p className={styles.sub}>Отметить визит можно после его начала.</p>}
      </div>
    </Card>
  );
}
