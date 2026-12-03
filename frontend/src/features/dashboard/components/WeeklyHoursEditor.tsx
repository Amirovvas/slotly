"use client";

import { useState } from "react";
import { Button, InlineError, Input, Notice, Switch } from "@/components/ui";
import type { WeekDayHours } from "@/types/api-models";
import dash from "@/app/dashboard.module.scss";
import styles from "@/app/specialist/schedule.module.scss";

const names = ["", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];

type Row = { dayOfWeek: number; isWorking: boolean; start: string; end: string };

const toRows = (data: WeekDayHours[]): Row[] =>
  [1, 2, 3, 4, 5, 6, 7].map((d) => {
    const row = data.find((x) => x.dayOfWeek === d);
    return { dayOfWeek: d, isWorking: row?.isWorking ?? false, start: row?.start ?? "10:00", end: row?.end ?? "19:00" };
  });

interface Props {
  initial: WeekDayHours[];
  onSave: (days: { dayOfWeek: number; isWorking: boolean; start?: string; end?: string }[]) => void;
  saving: boolean;
  error: unknown;
  saved: boolean;
}

/** Weekly working hours form (PUT replaces the whole week). Mount with `key` to reset from server data. */
export function WeeklyHoursEditor({ initial, onSave, saving, error, saved }: Props) {
  const [rows, setRows] = useState(() => toRows(initial));
  const update = (day: number, patch: Partial<Row>) => setRows((list) => list.map((r) => (r.dayOfWeek === day ? { ...r, ...patch } : r)));
  const invalid = rows.some((r) => r.isWorking && r.end <= r.start);

  return (
    <>
      <ul className={styles.week}>
        {rows.map((r) => (
          <li key={r.dayOfWeek} className={styles.day}>
            <Switch checked={r.isWorking} label={names[r.dayOfWeek]} className={styles.dayName} onChange={() => update(r.dayOfWeek, { isWorking: !r.isWorking })} />
            {r.isWorking ? (
              <div className={styles.range}>
                <Input type="time" value={r.start} onChange={(e) => update(r.dayOfWeek, { start: e.target.value })} aria-label={`${names[r.dayOfWeek]}: начало`} />
                <span>—</span>
                <Input type="time" value={r.end} onChange={(e) => update(r.dayOfWeek, { end: e.target.value })} aria-label={`${names[r.dayOfWeek]}: конец`} />
              </div>
            ) : (
              <span className={dash.muted}>Выходной</span>
            )}
          </li>
        ))}
      </ul>
      {invalid && <Notice tone="warning">Время окончания должно быть позже начала.</Notice>}
      <InlineError error={error} />
      {saved && <Notice tone="success">График сохранён</Notice>}
      <div className={dash.formActions}>
        <Button
          loading={saving}
          disabled={invalid}
          onClick={() => onSave(rows.map((r) => (r.isWorking ? r : { dayOfWeek: r.dayOfWeek, isWorking: false })))}
        >
          Сохранить график
        </Button>
      </div>
    </>
  );
}
