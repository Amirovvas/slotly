import { randomInt } from "node:crypto";
import { hashPassword } from "./auth.service.js";

const LETTERS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";

export function generateTemporaryPassword(length = 12, pick: (max: number) => number = randomInt): string {
  const alphabet = LETTERS + DIGITS;
  const chars = Array.from({ length }, () => alphabet[pick(alphabet.length)]!);
  if (!chars.some((c) => DIGITS.includes(c))) chars[pick(length)] = DIGITS[pick(DIGITS.length)]!;
  return chars.join("");
}

export const staffAccountService = {
  async prepareCredentials() {
    const temporaryPassword = generateTemporaryPassword();
    return { temporaryPassword, passwordHash: await hashPassword(temporaryPassword) };
  },
};
