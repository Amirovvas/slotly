import { format as formatDate } from "date-fns";
import { ru } from "date-fns/locale";

// App-wide locale settings. Texts and dates are Russian; money is shown the way it
// is written in Kyrgyzstan ("2 500 сом"). Each business stores its own currency;
// KGS is the default for new studios.
export const APP_LOCALE = "ru-RU";
const MONEY_LOCALE = "ru-KG";
export const DEFAULT_CURRENCY = "KGS";
export const DEFAULT_TIMEZONE = "Asia/Bishkek";

const formatters = new Map<string, Intl.NumberFormat>();
const formatter = (currency: string, exact: boolean) => {
  const key = `${currency}:${exact}`;
  if (!formatters.has(key)) {
    formatters.set(
      key,
      new Intl.NumberFormat(MONEY_LOCALE, {
        style: "currency",
        currency,
        ...(exact ? { minimumFractionDigits: 2 } : { maximumFractionDigits: 0 }),
      }),
    );
  }
  return formatters.get(key)!;
};

/** 2500 | "2500.00" → "2 500 сом" (API decimals arrive as strings) */
export const formatMoney = (amount: number | string, currency = DEFAULT_CURRENCY) => formatter(currency, false).format(Number(amount));
/** 2500 → "2 500,00 сом" */
export const formatMoneyExact = (amount: number | string, currency = DEFAULT_CURRENCY) => formatter(currency, true).format(Number(amount));

/** 4.9 | "4.9" → "4,9" */
export const formatRating = (value: number | string) => Number(value).toFixed(1).replace(".", ",");

/** 630 → "10:30" */
export const minuteToTime = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

/** ISO instant → "10:30" in the given IANA timezone. */
export const formatTimeInZone = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat(APP_LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso));

/** ISO instant → "3 дек. 2026, 10:30" in the given timezone. */
export const formatDateTimeInZone = (iso: string, timeZone?: string) =>
  new Intl.DateTimeFormat(APP_LOCALE, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso));

/** ISO instant → "четверг, 3 декабря" in the given timezone. */
export const formatDayInZone = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat(APP_LOCALE, { weekday: "long", day: "numeric", month: "long", timeZone }).format(new Date(iso));

/** Today as YYYY-MM-DD in a timezone (client-side only). */
export const todayInZone = (timeZone: string, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** 45 → "45 мин", 90 → "1 ч 30 мин" */
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} мин`;
  return m === 0 ? `${h} ч` : `${h} ч ${m} мин`;
}

/** Russian plural forms: pluralize(5, ["отзыв", "отзыва", "отзывов"]) → "отзывов" */
export function pluralize(n: number, forms: [string, string, string]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
}

/** "2026-12-03" → Date at local midnight (no timezone shift) */
export const parseDay = (isoDay: string) => new Date(`${isoDay}T00:00:00`);

/** → "четверг, 3 декабря" */
export const formatDayLong = (date: Date) => formatDate(date, "EEEE, d MMMM", { locale: ru });
/** → "3 дек." */
export const formatDayShort = (date: Date) => formatDate(date, "d MMM", { locale: ru });
/** → "декабрь 2026" */
export const formatMonthYear = (date: Date) => formatDate(date, "LLLL yyyy", { locale: ru });
/** → "чт" */
export const formatWeekdayShort = (date: Date) => formatDate(date, "EEEEEE", { locale: ru });
/** → "среда, 2 дек. 2026" */
export const formatDayWithYear = (date: Date) => formatDate(date, "EEEE, d MMM yyyy", { locale: ru });

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
