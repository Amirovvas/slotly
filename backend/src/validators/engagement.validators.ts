import { z } from "zod";
import { paginationSchema } from "../utils/pagination.js";
import { hhmm, isoDay, uuid } from "./common.js";

export const updateMeBody = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().regex(/^\+?[0-9\s()-]{10,20}$/, "Invalid phone").nullable(),
    avatarUrl: z.url().max(2048).nullable(),
  })
  .partial();

export const createReviewBody = z.object({
  appointmentId: uuid,
  businessId: uuid,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
});

export const replyReviewBody = z.object({ reply: z.string().trim().min(1).max(2000) });

export const joinWaitlistBody = z
  .object({
    branchId: uuid,
    serviceId: uuid,
    specialistId: uuid.optional(),
    preferredDate: isoDay,
    preferredTimeStart: hhmm,
    preferredTimeEnd: hhmm,
  })
  .refine((v) => v.preferredTimeEnd > v.preferredTimeStart, "preferredTimeEnd must be after preferredTimeStart");

export const businessScopeQuery = z.object({ businessId: uuid.optional() });

export const loyaltyTransactionsQuery = paginationSchema.extend({ businessId: uuid.optional() });

export const loyaltyProgramBody = z.object({
  name: z.string().trim().min(2).max(80),
  pointsPerUnit: z.number().min(0).max(100),
  isActive: z.boolean(),
});

export const notificationsQuery = paginationSchema.extend({
  unreadOnly: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});
