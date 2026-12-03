import { z } from "zod";
import { phoneRegex } from "./booking";

const password = z.string().min(8, "Минимум 8 символов").regex(/\d/, "Добавьте хотя бы одну цифру");

export const loginSchema = z.object({
  email: z.email("Введите корректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export const registerSchema = z.object({
  accountType: z.enum(["CUSTOMER", "BUSINESS_OWNER"]),
  fullName: z.string().trim().min(2, "Введите имя и фамилию"),
  email: z.email("Введите корректный email"),
  phone: z.string().trim().regex(phoneRegex, "Введите телефон в формате +996 700 000 000"),
  password,
  acceptTerms: z.boolean().refine((v) => v, "Нужно принять условия"),
});

export const forgotPasswordSchema = z.object({
  email: z.email("Введите корректный email"),
});

export const resetPasswordSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Пароли не совпадают",
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
