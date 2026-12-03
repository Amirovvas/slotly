import { z } from "zod";
import { MINUTES_PER_DAY } from "../utils/time.js";

export const uuid = z.uuid("Invalid id");
export const idParam = (name: string) => z.object({ [name]: uuid });
export const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
export const hhmm = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/, "Expected HH:mm")
  .transform((v) => {
    const [h = 0, m = 0] = v.split(":").map(Number);
    return h * 60 + m;
  });
export const minuteOfDay = z.number().int().min(0).max(MINUTES_PER_DAY);
export const money = z.coerce.number().min(0).max(10_000_000).multipleOf(0.01);
export const trimmed = (min = 1, max = 200) => z.string().trim().min(min).max(max);
export const optionalText = (max = 2000) => z.string().trim().max(max).optional().nullable();
export const url = z.url().max(2048);

/** IANA timezone validated by Intl. */
export const timezone = z.string().refine((tz) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}, "Unknown timezone");
