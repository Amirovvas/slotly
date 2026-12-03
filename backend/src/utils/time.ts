import { TZDate } from "@date-fns/tz";

/**
 * Time helpers. Rules:
 * - Instants are stored/compared as UTC `Date`.
 * - Local branch times are "YYYY-MM-DD" + minutes since local midnight,
 *   interpreted in the branch IANA timezone (DST-safe via @date-fns/tz).
 */

export const MINUTES_PER_DAY = 1440;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function assertIsoDay(day: string) {
  if (!DAY_RE.test(day)) throw new Error(`Invalid day: ${day}`);
}

function splitDay(day: string) {
  assertIsoDay(day);
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return { y, m, d };
}

/** Local wall-clock (day + minute) in `timeZone` → UTC instant. */
export function zonedToUtc(day: string, minute: number, timeZone: string): Date {
  const { y, m, d } = splitDay(day);
  const local = new TZDate(y, m - 1, d, Math.floor(minute / 60), minute % 60, 0, 0, timeZone);
  return new Date(local.getTime());
}

/** UTC instant → local day ("YYYY-MM-DD") and minute in `timeZone`. */
export function utcToZoned(instant: Date, timeZone: string): { day: string; minute: number } {
  const local = new TZDate(instant.getTime(), timeZone);
  const day = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(local.getDate()).padStart(2, "0")}`;
  return { day, minute: local.getHours() * 60 + local.getMinutes() };
}

/** ISO weekday of a calendar day: 1 = Monday … 7 = Sunday. */
export function isoWeekday(day: string): number {
  const { y, m, d } = splitDay(day);
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  return js === 0 ? 7 : js;
}

/** "YYYY-MM-DD" → Date at UTC midnight (for @db.Date columns). */
export function dayToDate(day: string): Date {
  const { y, m, d } = splitDay(day);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Date (@db.Date, UTC midnight) → "YYYY-MM-DD". */
export function dateToDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Today's local day in a timezone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return utcToZoned(now, timeZone).day;
}

export function addDays(day: string, days: number): string {
  const date = dayToDate(day);
  date.setUTCDate(date.getUTCDate() + days);
  return dateToDay(date);
}

/** "10:30" ↔ 630 */
export const hhmmToMinute = (value: string) => {
  const [h = 0, m = 0] = value.split(":").map(Number);
  return h * 60 + m;
};
export const minuteToHhmm = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

export const addMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);
