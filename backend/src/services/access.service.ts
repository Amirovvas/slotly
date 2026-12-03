import type { MembershipRole } from "../generated/prisma/client.js";
import { employeeRepository } from "../repositories/catalog.repository.js";
import type { CurrentUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";

export const MANAGE_ROLES: MembershipRole[] = ["OWNER", "MANAGER"];
export const STAFF_ROLES: MembershipRole[] = ["OWNER", "MANAGER", "SPECIALIST"];

/**
 * Authorization helpers. Every business-scoped operation must call one of
 * these — never rely on IDs, roles or ownership sent by the client.
 * Memberships come from our DB (loaded per request in `loadCurrentUser`).
 */
export const accessService = {
  membershipRole(user: CurrentUser, businessId: string): MembershipRole | null {
    return user.memberships.find((m) => m.businessId === businessId)?.role ?? null;
  },

  hasBusinessRole(user: CurrentUser, businessId: string, roles: MembershipRole[]) {
    const role = this.membershipRole(user, businessId);
    return role !== null && roles.includes(role);
  },

  /** Throws 403 unless the user has one of `roles` in the business. */
  assertBusinessRole(user: CurrentUser, businessId: string, roles: MembershipRole[] = MANAGE_ROLES) {
    if (!this.hasBusinessRole(user, businessId, roles)) throw AppError.forbidden();
  },

  /** Employee record of the current user in a business (or null). */
  findOwnEmployee: (user: CurrentUser, businessId: string) => employeeRepository.findActiveForUser(user.id, businessId),

  /** Managers of the business, or the specialist themself. */
  assertCanManageSpecialist(user: CurrentUser, specialist: { userId: string; businessId: string }) {
    if (this.hasBusinessRole(user, specialist.businessId, MANAGE_ROLES)) return;
    if (specialist.userId === user.id) return;
    throw AppError.forbidden();
  },
};
