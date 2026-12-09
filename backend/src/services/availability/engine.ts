import { addDays, isoWeekday, MINUTES_PER_DAY, minuteToHhmm, todayIn, utcToZoned, zonedToUtc } from "../../utils/time.js";

export interface Interval {
  start: number;
  end: number;
}

export interface WeeklyHours {
  isWorking: boolean;
  startMinute: number;
  endMinute: number;
}

export interface ExceptionInput {
  scope: "BRANCH" | "SPECIALIST";
  type: "DAY_OFF" | "BREAK" | "HOLIDAY" | "SPECIAL_HOURS";
  startMinute: number | null;
  endMinute: number | null;
}

export interface BusyInterval {
  startAt: Date;
  endAt: Date;
}

export interface AvailabilityInput {
  day: string;
  timeZone: string;
  branchHours: WeeklyHours | null;
  specialistHours: WeeklyHours | null;
  exceptions: ExceptionInput[];
  busy: BusyInterval[];
  durationMinutes: number;
  bufferMinutes: number;
  stepMinutes: number;
  minLeadMinutes: number;
  bookingHorizonDays: number;
  now: Date;
}

export interface Slot {
  startAt: Date;
  endAt: Date;
  time: string;
}

export const intersect = (a: Interval, b: Interval): Interval | null => {
  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);
  return end > start ? { start, end } : null;
};

export function subtract(list: Interval[], cut: Interval): Interval[] {
  const out: Interval[] = [];
  for (const i of list) {
    if (cut.end <= i.start || cut.start >= i.end) {
      out.push(i);
      continue;
    }
    if (cut.start > i.start) out.push({ start: i.start, end: cut.start });
    if (cut.end < i.end) out.push({ start: cut.end, end: i.end });
  }
  return out;
}

const fromHours = (h: WeeklyHours | null): Interval | null =>
  h && h.isWorking && h.endMinute > h.startMinute ? { start: h.startMinute, end: h.endMinute } : null;

const exceptionInterval = (e: ExceptionInput): Interval =>
  e.startMinute !== null && e.endMinute !== null ? { start: e.startMinute, end: e.endMinute } : { start: 0, end: MINUTES_PER_DAY };

export function workingWindows(input: Pick<AvailabilityInput, "branchHours" | "specialistHours" | "exceptions">): Interval[] {
  const special = (scope: ExceptionInput["scope"]) => input.exceptions.find((e) => e.scope === scope && e.type === "SPECIAL_HOURS");

  const branchSpecial = special("BRANCH");
  const branchWindow = branchSpecial ? exceptionInterval(branchSpecial) : fromHours(input.branchHours);
  if (!branchWindow) return [];

  const specialistSpecial = special("SPECIALIST");
  let specialistWindow: Interval | null;
  if (specialistSpecial) specialistWindow = exceptionInterval(specialistSpecial);
  else if (input.specialistHours) specialistWindow = fromHours(input.specialistHours);
  else specialistWindow = branchWindow;

  if (!specialistWindow) return [];
  const base = intersect(branchWindow, specialistWindow);
  if (!base) return [];

  let windows = [base];
  for (const e of input.exceptions) {
    if (e.type === "SPECIAL_HOURS") continue;
    windows = subtract(windows, exceptionInterval(e));
  }
  return windows;
}

export function busyToLocal(day: string, timeZone: string, busy: BusyInterval[], bufferMinutes: number): Interval[] {
  return busy
    .map((b) => {
      const s = utcToZoned(b.startAt, timeZone);
      const e = utcToZoned(b.endAt, timeZone);
      const start = s.day < day ? 0 : s.day > day ? MINUTES_PER_DAY : s.minute;
      const end = e.day > day ? MINUTES_PER_DAY : e.day < day ? 0 : e.minute;
      return { start: Math.max(0, start - bufferMinutes), end: Math.min(MINUTES_PER_DAY, end + bufferMinutes) };
    })
    .filter((i) => i.end > i.start);
}

export function computeSlots(input: AvailabilityInput): Slot[] {
  const today = todayIn(input.timeZone, input.now);
  if (input.day < today || input.day > addDays(today, input.bookingHorizonDays)) return [];

  let free = workingWindows(input);
  for (const b of busyToLocal(input.day, input.timeZone, input.busy, input.bufferMinutes)) free = subtract(free, b);

  const earliest = input.now.getTime() + input.minLeadMinutes * 60_000;
  const slots: Slot[] = [];

  for (const window of free) {
    let t = Math.ceil(window.start / input.stepMinutes) * input.stepMinutes;
    for (; t + input.durationMinutes <= window.end; t += input.stepMinutes) {
      const startAt = zonedToUtc(input.day, t, input.timeZone);
      if (startAt.getTime() < earliest) continue;
      slots.push({ startAt, endAt: new Date(startAt.getTime() + input.durationMinutes * 60_000), time: minuteToHhmm(t) });
    }
  }
  return slots.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
}

export { isoWeekday };
