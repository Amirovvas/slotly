import clsx from "clsx";
import { Avatar } from "@/components/ui";
import { appointmentStatusMeta } from "@/features/appointments/status";
import type { AppointmentStatus } from "@/types/api-models";
import styles from "./DayCalendar.module.scss";

export interface CalendarColumn {
  id: string;
  label: string;
  sublabel?: string;
  avatarUrl?: string | null;
  showAvatar?: boolean;
}

export interface CalendarEvent {
  id: string;
  columnId: string;
  /** Minutes since local midnight (branch timezone). */
  startMinute: number;
  durationMinutes: number;
  title: string;
  subtitle: string;
  status: AppointmentStatus | "BREAK";
}

const START_HOUR = 8;
const END_HOUR = 22;
const PX_PER_MIN = 1.2;

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Resource-style grid: one column per specialist (or per day). */
export function DayCalendar({ columns, events }: { columns: CalendarColumn[]; events: CalendarEvent[] }) {
  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
  const height = (END_HOUR - START_HOUR) * 60 * PX_PER_MIN;

  return (
    <div className={styles.wrap}>
      <div className={styles.calendar} style={{ gridTemplateColumns: `56px repeat(${columns.length}, minmax(140px, 1fr))` }}>
        <div className={styles.corner} />
        {columns.map((col) => (
          <div key={col.id} className={styles.columnHead}>
            {col.showAvatar && <Avatar name={col.label} src={col.avatarUrl} size={28} />}
            <div>
              <p className={styles.columnLabel}>{col.label}</p>
              {col.sublabel && <p className={styles.columnSub}>{col.sublabel}</p>}
            </div>
          </div>
        ))}

        <div className={styles.timeline} style={{ height }}>
          {hours.map((h) => (
            <span key={h} className={styles.hour} style={{ top: (h - START_HOUR) * 60 * PX_PER_MIN }}>
              {String(h).padStart(2, "0")}:00
            </span>
          ))}
        </div>

        {columns.map((col) => (
          <div key={col.id} className={styles.column} style={{ height }}>
            {hours.map((h) => (
              <span key={h} className={styles.gridLine} style={{ top: (h - START_HOUR) * 60 * PX_PER_MIN }} />
            ))}
            {events
              .filter((e) => e.columnId === col.id)
              .map((event) => {
                const top = Math.max(0, (event.startMinute - START_HOUR * 60) * PX_PER_MIN);
                const tone = event.status === "BREAK" ? "break" : appointmentStatusMeta[event.status].tone;
                return (
                  <div
                    key={event.id}
                    className={clsx(styles.event, styles[tone])}
                    style={{ top, height: Math.max(event.durationMinutes * PX_PER_MIN - 4, 28) }}
                    title={`${hhmm(event.startMinute)} · ${event.title}`}
                  >
                    <p className={styles.eventTime}>{hhmm(event.startMinute)}</p>
                    <p className={styles.eventTitle}>{event.title}</p>
                    {event.durationMinutes >= 40 && <p className={styles.eventSub}>{event.subtitle}</p>}
                  </div>
                );
              })}
          </div>
        ))}
      </div>
    </div>
  );
}
