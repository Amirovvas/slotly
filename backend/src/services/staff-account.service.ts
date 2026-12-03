import { randomInt } from "node:crypto";
import { logger } from "../config/logger.js";
import { supabaseAdmin } from "../config/supabase.js";
import { AppError } from "../utils/app-error.js";

// No look-alike characters (0/O, 1/l/I) — the owner dictates or sends this to the specialist.
const LETTERS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";

/**
 * Random temporary password: 12 characters from a CSPRNG, always containing a
 * digit (our password rule). Pure apart from the randomness source.
 */
export function generateTemporaryPassword(length = 12, pick: (max: number) => number = randomInt): string {
  const alphabet = LETTERS + DIGITS;
  const chars = Array.from({ length }, () => alphabet[pick(alphabet.length)]!);
  if (!chars.some((c) => DIGITS.includes(c))) chars[pick(length)] = DIGITS[pick(DIGITS.length)]!;
  return chars.join("");
}

/**
 * Creates a Supabase Auth account for a specialist who has no Slotly account yet.
 * Called only after the caller was authorised as owner/manager of the business.
 * The email is marked confirmed: the owner vouches for it, and no email is sent.
 */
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
        // Signed up in Supabase but never opened Slotly, so we have no profile row yet.
        throw AppError.conflict("This email is already registered. Ask the specialist to sign in to Slotly once, then add them again.");
      }
      logger.error({ err: error }, "Failed to create staff auth account");
      throw AppError.serviceUnavailable("Could not create the specialist account. Try again later.");
    }
    return { supabaseUserId: data.user.id, temporaryPassword };
  },

  /** Compensation when the database part of adding a specialist fails. Best effort. */
  async remove(supabaseUserId: string) {
    const { error } = (await supabaseAdmin?.auth.admin.deleteUser(supabaseUserId)) ?? {};
    if (error) logger.error({ err: error, supabaseUserId }, "Failed to roll back staff auth account");
  },
};
