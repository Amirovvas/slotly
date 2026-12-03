"use client";

import { useState } from "react";
import { Badge, Button, Card, EmptyState, ErrorState, Field, Icon, InlineError, Input, LoadingRows, Select, type IconName } from "@/components/ui";
import { useScheduleExceptions, useSpecialistMutations } from "@/features/businesses/api";
import { tomorrowIn } from "@/lib/dates";
import type { ScheduleException, Specialist } from "@/types/api-models";
import dash from "@/app/dashboard.module.scss";
import styles from "@/app/specialist/schedule.module.scss";

const typeMeta: Record<ScheduleException["type"], { label: string; icon: IconName }> = {
  BREAK: { label: "Перерыв", icon: "coffee" },
  DAY_OFF: { label: "Выходной", icon: "sun" },
  HOLIDAY: { label: "Отпуск / праздник", icon: "gift" },
  SPECIAL_HOURS: { label: "Особые часы", icon: "clockSm" },
};

const dayFmt = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" });

/** Breaks or days off of the current specialist (schedule exceptions API). */
export function ScheduleExceptionsPanel({ kind, specialist }: { kind: "breaks" | "days-off"; specialist: Specialist }) {
  const list = useScheduleExceptions(specialist.id);
  const { addException, deleteException } = useSpecialistMutations(specialist.id);
  const [type, setType] = useState<ScheduleException["type"]>(kind === "breaks" ? "BREAK" : "DAY_OFF");
  const [date, setDate] = useState(() => tomorrowIn(specialist.branch.timezone));
  const [start, setStart] = useState("13:00");
  const [end, setEnd] = useState("14:00");
  const [reason, setReason] = useState("");

  const withTime = type === "BREAK" || type === "SPECIAL_HOURS";
  const items = (list.data ?? []).filter((e) => (kind === "breaks" ? e.type === "BREAK" : e.type !== "BREAK"));

  const add = () =>
    addException.mutate(
      { type, date, start: withTime ? start : undefined, end: withTime ? end : undefined, reason: reason || undefined },
      { onSuccess: () => setReason("") },
    );

  return (
    <div className={dash.split}>
      <Card padding="lg">
        {list.isError ? (
          <ErrorState compact error={list.error} onRetry={() => list.refetch()} />
        ) : list.isPending ? (
          <LoadingRows rows={3} height={56} />
        ) : items.length === 0 ? (
          <EmptyState icon={kind === "breaks" ? "coffee" : "sun"} title="Пока пусто" description="Добавьте исключение в графике — клиенты не смогут записаться на это время." />
        ) : (
          <ul>
            {items.map((item) => (
              <li key={item.id} className={styles.item}>
                <span className={styles.itemIcon}>
                  <Icon name={typeMeta[item.type].icon} size={20} />
                </span>
                <div className={styles.itemMain}>
                  <p className={styles.itemTitle}>{item.reason ?? typeMeta[item.type].label}</p>
                  <p className={dash.muted}>
                    {dayFmt.format(new Date(`${item.date}T00:00:00`))}
                    {item.start && `, ${item.start}–${item.end}`}
                  </p>
                </div>
                <Badge tone="neutral">{typeMeta[item.type].label}</Badge>
                <button
                  type="button"
                  className={dash.iconButton}
                  aria-label={`Удалить «${item.reason ?? typeMeta[item.type].label}»`}
                  disabled={deleteException.isPending}
                  onClick={() => deleteException.mutate(item.id)}
                >
                  <Icon name="trash" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <InlineError error={deleteException.error} />
      </Card>

      <Card padding="lg">
        <h2 className={dash.cardTitle}>{kind === "breaks" ? "Добавить перерыв" : "Добавить выходной"}</h2>
        <p className={dash.muted}>Уже существующие записи не отменяются — перенесите их вручную при необходимости.</p>
        <div className={dash.formGrid}>
          {kind === "days-off" && (
            <Field label="Тип" htmlFor="ex-type" className={dash.full}>
              <Select id="ex-type" value={type} onChange={(e) => setType(e.target.value as ScheduleException["type"])}>
                <option value="DAY_OFF">Выходной</option>
                <option value="HOLIDAY">Отпуск / праздник</option>
                <option value="SPECIAL_HOURS">Особые часы работы</option>
              </Select>
            </Field>
          )}
          <Field label="Дата" htmlFor="ex-date" className={dash.full}>
            <Input id="ex-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          {withTime && (
            <>
              <Field label="С" htmlFor="ex-start">
                <Input id="ex-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
              </Field>
              <Field label="До" htmlFor="ex-end">
                <Input id="ex-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
              </Field>
            </>
          )}
          <Field label="Комментарий" htmlFor="ex-reason" className={dash.full}>
            <Input id="ex-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={kind === "breaks" ? "Обед" : "Личные дела"} />
          </Field>
          <div className={dash.full}>
            <InlineError error={addException.error} />
          </div>
          <Button fullWidth className={dash.full} iconLeft="plus" loading={addException.isPending} disabled={withTime && end <= start} onClick={add}>
            Добавить
          </Button>
        </div>
      </Card>
    </div>
  );
}
