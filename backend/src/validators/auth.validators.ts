import { z } from "zod";

const email = z.email().max(254).transform((v) => v.trim().toLowerCase());
const password = z.string().min(8).max(72).regex(/\d/, "Password must contain a digit");

export const registerBody = z.object({
  email,
  password,
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(32).optional().nullable(),
  accountType: z.enum(["CUSTOMER", "BUSINESS_OWNER"]).default("CUSTOMER"),
});

export const loginBody = z.object({
  email,
  password: z.string().min(1).max(72),
});

export const changePasswordBody = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: password,
});
