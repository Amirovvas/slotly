import { addDays, format } from "date-fns";
import { todayInZone } from "./format";

export const shiftDay = (day: string, n: number) => format(addDays(new Date(`${day}T00:00:00`), n), "yyyy-MM-dd");

export const tomorrowIn = (timeZone: string) => shiftDay(todayInZone(timeZone), 1);

function tzOffsetMs(instant: number, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(instant))
      .map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year!, +parts.month! - 1, +parts.day!, +parts.hour!, +parts.minute!, +parts.second!);
  return asUtc - instant;
}

export function zonedMidnight(day: string, timeZone: string) {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const guess = Date.UTC(y, m - 1, d);
  return new Date(guess - tzOffsetMs(guess - tzOffsetMs(guess, timeZone), timeZone));
}

export const zonedDayRange = (day: string, timeZone: string, days = 1) => ({
  from: zonedMidnight(day, timeZone).toISOString(),
  to: zonedMidnight(shiftDay(day, days), timeZone).toISOString(),
});
