import { randomInt } from "node:crypto";
import { logger } from "../config/logger.js";
import { supabaseAdmin } from "../config/supabase.js";
import { AppError } from "../utils/app-error.js";

const LETTERS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";

export function generateTemporaryPassword(length = 12, pick: (max: number) => number = randomInt): string {
  const alphabet = LETTERS + DIGITS;
  const chars = Array.from({ length }, () => alphabet[pick(alphabet.length)]!);
  if (!chars.some((c) => DIGITS.includes(c))) chars[pick(length)] = DIGITS[pick(DIGITS.length)]!;
  return chars.join("");
}

export const staffAccountService = {
  async create(email: string, fullName: string) {
    if (!supabaseAdmin) throw AppError.serviceUnavailable("Creating staff accounts is not configured on the server");

    const temporaryPassword = generateTemporaryPassword();
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error || !data.user) {
      if (error?.code === "email_exists" || error?.status === 422) {
        throw AppError.conflict("This email is already registered. Ask the specialist to sign in to Slotly once, then add them again.");
      }
      logger.error({ err: error }, "Failed to create staff auth account");
      throw AppError.serviceUnavailable("Could not create the specialist account. Try again later.");
    }
    return { supabaseUserId: data.user.id, temporaryPassword };
  },

  async remove(supabaseUserId: string) {
    const { error } = (await supabaseAdmin?.auth.admin.deleteUser(supabaseUserId)) ?? {};
    if (error) logger.error({ err: error, supabaseUserId }, "Failed to roll back staff auth account");
  },
};
