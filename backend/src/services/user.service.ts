import { businessRepository } from "../repositories/business.repository.js";
import { employeeRepository } from "../repositories/catalog.repository.js";
import { userRepository, type UserWithAccess } from "../repositories/user.repository.js";
import type { AuthIdentity, CurrentUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueViolation } from "../utils/db-errors.js";
import { cacheCurrentUser, getCachedCurrentUser, invalidateCurrentUser } from "./current-user-cache.js";

export const toCurrentUser = (user: UserWithAccess): CurrentUser => ({
  id: user.id,
  supabaseUserId: user.supabaseUserId,
  email: user.email,
  fullName: user.fullName,
  roles: user.roles.map((r) => r.role),
  memberships: user.memberships,
});

export const userService = {
  async syncFromIdentity(identity: AuthIdentity): Promise<CurrentUser> {
    const cached = getCachedCurrentUser(identity.supabaseUserId);
    if (cached) return cached;

    const existing = await userRepository.findBySupabaseId(identity.supabaseUserId);
    if (existing) {
      const current = toCurrentUser(existing);
      cacheCurrentUser(current);
      return current;
    }

    if (!identity.email) throw AppError.badRequest("Account has no email address");

    try {
      const created = await userRepository.createWithCustomerRole({
        supabaseUserId: identity.supabaseUserId,
        email: identity.email,
        fullName: identity.fullName?.trim() || identity.email.split("@")[0]!,
        phone: identity.phone,
      });
      return toCurrentUser(created);
    } catch (err) {
      if (isUniqueViolation(err)) {
        const again = await userRepository.findBySupabaseId(identity.supabaseUserId);
        if (again) return toCurrentUser(again);
        throw AppError.conflict("Email is already linked to another account");
      }
      throw err;
    }
  },

  async getProfile(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");
    const [employees, businesses] = await Promise.all([
      employeeRepository.findAllForUser(userId),
      businessRepository.namesByIds(user.memberships.map((m) => m.businessId)),
    ]);
    return {
      ...serializeProfile(user),
      employees,
      memberships: user.memberships.map((m) => ({ ...m, businessName: businesses.find((b) => b.id === m.businessId)?.name ?? "" })),
    };
  },

  async updateProfile(userId: string, data: { fullName?: string; phone?: string | null; avatarUrl?: string | null }) {
    const updated = await userRepository.update(userId, data);
    invalidateCurrentUser(userId);
    return serializeProfile(updated);
  },
};

export function serializeProfile(user: UserWithAccess) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    roles: user.roles.map((r) => r.role),
    memberships: user.memberships,
    createdAt: user.createdAt,
  };
}
