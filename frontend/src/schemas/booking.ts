import { z } from "zod";

// Client-side validation for UX only — the backend re-validates everything.
export const phoneRegex = /^\+?[0-9\s()-]{10,20}$/;

export const bookingDetailsSchema = z.object({
  phone: z.string().trim().regex(phoneRegex, "Введите телефон в формате +996 700 000 000"),
  comment: z.string().max(500, "Не более 500 символов").optional(),
});

export type BookingDetailsValues = z.infer<typeof bookingDetailsSchema>;
