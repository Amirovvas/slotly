"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Card, CellStack, EmptyState, ErrorState, Icon, InlineError, LoadingRows, Table } from "@/components/ui";
import { useAppointmentMutations } from "@/features/appointments/api";
import { appointmentStatusMeta } from "@/features/appointments/status";
import { formatDuration, formatMoney, formatTimeInZone, pluralize } from "@/lib/format";
import type { Appointment } from "@/types/api-models";
import styles from "./AppointmentsTable.module.scss";

interface Props {
  title: string;
  appointments: Appointment[] | undefined;
  isPending?: boolean;
  error?: unknown;
  onRetry?: () => void;
  calendarHref: string;
  showSpecialist?: boolean;
  showDate?: boolean;
  tools?: ReactNode;
}

type Action = "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCEL";

/** Allowed actions mirror the backend state machine (the server re-checks). */
function actionsFor(a: Appointment): { value: Action; label: string }[] {
  const started = new Date(a.startAt) <= new Date();
  if (a.status === "PENDING") return [{ value: "CONFIRMED", label: "Подтвердить" }, { value: "CANCEL", label: "Отменить" }];
  if (a.status === "CONFIRMED") {
    return [
      ...(started ? [{ value: "COMPLETED" as const, label: "Визит состоялся" }, { value: "NO_SHOW" as const, label: "Неявка" }] : []),
      { value: "CANCEL", label: "Отменить" },
    ];
  }
  return [];
}

/** Figma "Appointment schedule" card. */
export function AppointmentsTable({ title, appointments, isPending, error, onRetry, calendarHref, showSpecialist = true, showDate, tools }: Props) {
  const { updateStatus, cancel } = useAppointmentMutations();
  const count = appointments?.length ?? 0;

  const run = (a: Appointment, action: Action) => {
    if (action === "CANCEL") cancel.mutate({ id: a.id, reason: "Отменено студией" });
    else updateStatus.mutate({ id: a.id, status: action });
  };

  return (
    <Card padding="none" className={styles.card}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.subtitle}>
            {count} {pluralize(count, ["запись", "записи", "записей"])}
          </p>
        </div>
        {tools && <div className={styles.tools}>{tools}</div>}
      </div>

      <InlineError error={updateStatus.error ?? cancel.error} />

      {error ? (
        <div className={styles.state}>
          <ErrorState compact error={error} onRetry={onRetry} />
        </div>
      ) : isPending ? (
        <div className={styles.state}>
          <LoadingRows rows={4} height={44} />
        </div>
      ) : count === 0 ? (
        <EmptyState title="Записей нет" description="Здесь появятся визиты клиентов." />
      ) : (
        <Table>
          <thead>
            <tr>
              <th style={{ width: showDate ? 120 : 88 }}>Время</th>
              <th>Клиент</th>
              <th>Услуга</th>
              <th style={{ width: 150 }}>Статус</th>
              <th style={{ width: 96 }}>Сумма</th>
              <th style={{ width: 150 }} aria-label="Действия" />
            </tr>
          </thead>
          <tbody>
            {appointments!.map((a) => {
              const status = appointmentStatusMeta[a.status];
              const actions = actionsFor(a);
              const busy = (updateStatus.isPending && updateStatus.variables?.id === a.id) || (cancel.isPending && cancel.variables?.id === a.id);
              return (
                <tr key={a.id}>
                  <td className={styles.time}>
                    {showDate && <span className={styles.date}>{new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", timeZone: a.branch.timezone }).format(new Date(a.startAt))}</span>}
                    {formatTimeInZone(a.startAt, a.branch.timezone)}
                  </td>
                  <td>
                    <CellStack primary={a.customer.fullName} secondary={a.customer.phone ?? a.customer.email} />
                  </td>
                  <td>
                    <CellStack
                      strong={false}
                      primary={a.service.name}
                      secondary={`${formatDuration(a.service.durationMinutes)}${showSpecialist ? `, ${a.specialist.fullName}` : ""}`}
                    />
                  </td>
                  <td>
                    <Badge tone={status.tone} variant="status">
                      {status.label}
                    </Badge>
                  </td>
                  <td className={styles.amount}>{formatMoney(a.priceAtBooking, a.currency)}</td>
                  <td>
                    {actions.length > 0 && (
                      <label className={styles.actionSelect}>
                        <span className="sr-only">Действия с записью {a.customer.fullName}</span>
                        <select
                          value=""
                          disabled={busy}
                          onChange={(e) => e.target.value && run(a, e.target.value as Action)}
                          aria-label={`Действия с записью ${a.customer.fullName}`}
                        >
                          <option value="">{busy ? "Сохраняем…" : "Действие"}</option>
                          {actions.map((x) => (
                            <option key={x.value} value={x.value}>
                              {x.label}
                            </option>
                          ))}
                        </select>
                        <Icon name="chevronDown" size={14} />
                      </label>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      <div className={styles.foot}>
        <span>
          Показаны {count} {pluralize(count, ["запись", "записи", "записей"])}
        </span>
        <Link href={calendarHref} className={styles.footLink}>
          Открыть календарь
        </Link>
      </div>
    </Card>
  );
}
