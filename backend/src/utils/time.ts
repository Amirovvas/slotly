import { TZDate } from "@date-fns/tz";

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

export function zonedToUtc(day: string, minute: number, timeZone: string): Date {
  const { y, m, d } = splitDay(day);
  const local = new TZDate(y, m - 1, d, Math.floor(minute / 60), minute % 60, 0, 0, timeZone);
  return new Date(local.getTime());
}

export function utcToZoned(instant: Date, timeZone: string): { day: string; minute: number } {
  const local = new TZDate(instant.getTime(), timeZone);
  const day = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(local.getDate()).padStart(2, "0")}`;
  return { day, minute: local.getHours() * 60 + local.getMinutes() };
}

export function isoWeekday(day: string): number {
  const { y, m, d } = splitDay(day);
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return js === 0 ? 7 : js;
}

export function dayToDate(day: string): Date {
  const { y, m, d } = splitDay(day);
  return new Date(Date.UTC(y, m - 1, d));
}

export function dateToDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayIn(timeZone: string, now: Date = new Date()): string {
  return utcToZoned(now, timeZone).day;
}

export function addDays(day: string, days: number): string {
  const date = dayToDate(day);
  date.setUTCDate(date.getUTCDate() + days);
  return dateToDay(date);
}

export const hhmmToMinute = (value: string) => {
  const [h = 0, m = 0] = value.split(":").map(Number);
  return h * 60 + m;
};
export const minuteToHhmm = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

export const addMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);
