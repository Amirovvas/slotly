import { z } from "zod";
import { paginationSchema } from "../utils/pagination.js";
import { hhmm, isoDay, money, optionalText, timezone, trimmed, url, uuid } from "./common.js";

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Only latin letters, digits and dashes")
  .min(3)
  .max(60);

export const listBusinessesQuery = paginationSchema.extend({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  city: z.string().trim().max(100).optional(),
  sort: z.enum(["rating", "newest", "name"]).default("rating"),
});

const bookingRules = {
  cancellationWindowHours: z.number().int().min(0).max(168),
  bufferMinutes: z.number().int().min(0).max(120),
  minLeadMinutes: z.number().int().min(0).max(10_080),
  bookingHorizonDays: z.number().int().min(1).max(365),
  slotStepMinutes: z.number().int().refine((v) => [5, 10, 15, 20, 30, 60].includes(v), "Allowed: 5,10,15,20,30,60"),
  autoConfirm: z.boolean(),
};

export const createBusinessBody = z.object({
  name: trimmed(2, 120),
  slug: slug.optional(),
  description: optionalText(),
  categoryId: uuid.optional(),
  logoUrl: url.optional(),
  coverUrl: url.optional(),
  currency: z.string().length(3).toUpperCase().default("KGS"),
  // The first branch is created together with the business.
  branch: z.object({
    name: trimmed(1, 120),
    address: trimmed(3, 300),
    city: trimmed(2, 120),
    phone: z.string().trim().max(30).optional(),
    timezone: timezone.default("Asia/Bishkek"),
  }),
});

export const updateBusinessBody = z
  .object({
    name: trimmed(2, 120),
    slug,
    description: optionalText(),
    categoryId: uuid.nullable(),
    logoUrl: url.nullable(),
    coverUrl: url.nullable(),
    currency: z.string().length(3).toUpperCase(),
    status: z.enum(["DRAFT", "ACTIVE"]),
    ...bookingRules,
  })
  .partial();

export const branchBody = z.object({
  name: trimmed(1, 120),
  address: trimmed(3, 300),
  city: trimmed(2, 120),
  phone: z.string().trim().max(30).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  timezone: timezone.default("Asia/Bishkek"),
});
export const updateBranchBody = branchBody.partial().extend({ status: z.enum(["ACTIVE", "INACTIVE"]).optional() });

export const serviceBody = z.object({
  name: trimmed(2, 120),
  description: optionalText(1000),
  category: z.string().trim().max(80).optional().nullable(),
  durationMinutes: z.number().int().min(5).max(720),
  price: money,
  imageUrl: url.optional().nullable(),
  isActive: z.boolean().default(true),
});
export const updateServiceBody = serviceBody.partial();

export const createSpecialistBody = z.object({
  /** Existing Slotly user is linked; otherwise an account is created with a temporary password. */
  email: z.email().transform((v) => v.toLowerCase()),
  /** Required only when the email has no Slotly account yet (name for the new profile). */
  fullName: trimmed(2, 120).optional(),
  branchId: uuid,
  position: trimmed(2, 80),
  bio: optionalText(1000),
  serviceIds: z.array(uuid).max(200).default([]),
  role: z.enum(["SPECIALIST", "MANAGER"]).default("SPECIALIST"),
});

export const updateSpecialistBody = z
  .object({
    position: trimmed(2, 80),
    bio: optionalText(1000),
    photoUrl: url.nullable(),
    branchId: uuid,
    employmentStatus: z.enum(["ACTIVE", "INACTIVE"]),
    serviceIds: z.array(uuid).max(200),
  })
  .partial();

export const listSpecialistsQuery = z.object({
  branchId: uuid.optional(),
  serviceId: uuid.optional(),
});

const weekDay = z
  .object({
    dayOfWeek: z.number().int().min(1).max(7),
    isWorking: z.boolean(),
    start: hhmm.optional(),
    end: hhmm.optional(),
  })
  .refine((d) => !d.isWorking || (d.start !== undefined && d.end !== undefined && d.end > d.start), {
    message: "Working days need start < end",
  });

export const weeklyHoursBody = z.object({
  days: z
    .array(weekDay)
    .max(7)
    .refine((days) => new Set(days.map((d) => d.dayOfWeek)).size === days.length, "Duplicate dayOfWeek"),
});

export const scheduleExceptionBody = z
  .object({
    type: z.enum(["DAY_OFF", "BREAK", "HOLIDAY", "SPECIAL_HOURS"]),
    date: isoDay,
    start: hhmm.optional(),
    end: hhmm.optional(),
    reason: z.string().trim().max(200).optional(),
  })
  .refine((e) => (e.type === "BREAK" || e.type === "SPECIAL_HOURS" ? e.start !== undefined && e.end !== undefined && e.end > e.start : true), {
    message: "BREAK and SPECIAL_HOURS need start < end",
  });

export const exceptionsQuery = z.object({ from: isoDay.optional(), to: isoDay.optional() });
