import { format as formatDate } from "date-fns";
import { ru } from "date-fns/locale";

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

export const formatMoney = (amount: number | string, currency = DEFAULT_CURRENCY) => formatter(currency, false).format(Number(amount));
export const formatMoneyExact = (amount: number | string, currency = DEFAULT_CURRENCY) => formatter(currency, true).format(Number(amount));

export const formatRating = (value: number | string) => Number(value).toFixed(1).replace(".", ",");

export const minuteToTime = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

export const formatTimeInZone = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat(APP_LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso));

export const formatDateTimeInZone = (iso: string, timeZone?: string) =>
  new Intl.DateTimeFormat(APP_LOCALE, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso));

export const formatDayInZone = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat(APP_LOCALE, { weekday: "long", day: "numeric", month: "long", timeZone }).format(new Date(iso));

export const todayInZone = (timeZone: string, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} мин`;
  return m === 0 ? `${h} ч` : `${h} ч ${m} мин`;
}

export function pluralize(n: number, forms: [string, string, string]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
}

export const parseDay = (isoDay: string) => new Date(`${isoDay}T00:00:00`);

export const formatDayLong = (date: Date) => formatDate(date, "EEEE, d MMMM", { locale: ru });
export const formatDayShort = (date: Date) => formatDate(date, "d MMM", { locale: ru });
export const formatMonthYear = (date: Date) => formatDate(date, "LLLL yyyy", { locale: ru });
export const formatWeekdayShort = (date: Date) => formatDate(date, "EEEEEE", { locale: ru });
export const formatDayWithYear = (date: Date) => formatDate(date, "EEEE, d MMM yyyy", { locale: ru });

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
