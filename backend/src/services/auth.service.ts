import bcrypt from "bcryptjs";
import { userRepository } from "../repositories/user.repository.js";
import type { Role } from "../types/models.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueViolation } from "../utils/db-errors.js";
import { invalidateCurrentUser } from "./current-user-cache.js";

const BCRYPT_ROUNDS = 11;
const DUMMY_HASH = bcrypt.hashSync("timing-safe-placeholder", BCRYPT_ROUNDS);
const INVALID_CREDENTIALS = "Invalid email or password";

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);

export const authService = {
  async register(input: {
    email: string;
    password: string;
    fullName: string;
    phone?: string | null;
    accountType: "CUSTOMER" | "BUSINESS_OWNER";
  }) {
    const roles: Role[] = input.accountType === "BUSINESS_OWNER" ? ["CUSTOMER", "BUSINESS_OWNER"] : ["CUSTOMER"];
    try {
      return await userRepository.create({
        email: input.email,
        fullName: input.fullName,
        phone: input.phone,
        passwordHash: await hashPassword(input.password),
        roles,
      });
    } catch (err) {
      if (isUniqueViolation(err)) throw AppError.conflict("A user with this email already exists");
      throw err;
    }
  },

  async login(email: string, password: string) {
    const credentials = await userRepository.findCredentials({ email });
    const valid = await bcrypt.compare(password, credentials?.passwordHash ?? DUMMY_HASH);
    if (!credentials || !valid) throw AppError.unauthorized(INVALID_CREDENTIALS);
    return credentials.id;
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const credentials = await userRepository.findCredentials({ id: userId });
    if (!credentials || !(await bcrypt.compare(currentPassword, credentials.passwordHash))) {
      throw AppError.badRequest("Current password is incorrect", [{ path: "currentPassword", message: "Current password is incorrect" }]);
    }
    await userRepository.setPasswordHash(userId, await hashPassword(newPassword));
    invalidateCurrentUser(userId);
  },
};
