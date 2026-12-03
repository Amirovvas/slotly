import { z } from "zod";
import { paginationSchema } from "../utils/pagination.js";
import { isoDay, uuid } from "./common.js";

export const availabilityQuery = z.object({
  branchId: uuid,
  serviceId: uuid,
  specialistId: uuid.optional(),
  date: isoDay,
});

export const createAppointmentBody = z.object({
  branchId: uuid,
  serviceId: uuid,
  specialistId: uuid,
  /** Exact slot start (UTC ISO string) as returned by GET /availability. */
  startAt: z.iso.datetime({ offset: true }).transform((v) => new Date(v)),
  notes: z.string().trim().max(500).optional(),
});

export const listAppointmentsQuery = paginationSchema.extend({
  scope: z.enum(["customer", "business", "specialist"]).default("customer"),
  businessId: uuid.optional(),
  branchId: uuid.optional(),
  specialistId: uuid.optional(),
  status: z
    .string()
    .transform((v) => v.split(","))
    .pipe(z.array(z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"])))
    .optional(),
  from: z.iso.datetime({ offset: true }).transform((v) => new Date(v)).optional(),
  to: z.iso.datetime({ offset: true }).transform((v) => new Date(v)).optional(),
  order: z.enum(["asc", "desc"]).default("asc"),
});

export const updateAppointmentBody = z
  .object({
    status: z.enum(["CONFIRMED", "COMPLETED", "NO_SHOW"]),
    notes: z.string().trim().max(500).nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const cancelAppointmentBody = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const rescheduleAppointmentBody = z.object({
  startAt: z.iso.datetime({ offset: true }).transform((v) => new Date(v)),
  specialistId: uuid.optional(),
});
