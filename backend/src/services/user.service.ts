import { businessRepository } from "../repositories/business.repository.js";
import { employeeRepository } from "../repositories/catalog.repository.js";
import { userRepository, type UserWithAccess } from "../repositories/user.repository.js";
import type { CurrentUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";
import { cacheCurrentUser, getCachedCurrentUser, invalidateCurrentUser } from "./current-user-cache.js";

export const toCurrentUser = (user: UserWithAccess): CurrentUser => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  roles: user.roles.map((r) => r.role),
  memberships: user.memberships,
});

export const userService = {
  async loadCurrentUser(userId: string): Promise<CurrentUser> {
    const cached = getCachedCurrentUser(userId);
    if (cached) return cached;

    const user = await userRepository.findById(userId);
    if (!user) throw AppError.unauthorized("Account no longer exists");
    const current = toCurrentUser(user);
    cacheCurrentUser(current);
    return current;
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
