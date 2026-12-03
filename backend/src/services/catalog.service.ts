import type { z } from "zod";
import { prisma } from "../config/prisma.js";
import { businessRepository } from "../repositories/business.repository.js";
import { branchRepository, employeeRepository, serviceRepository, type SpecialistWithRelations } from "../repositories/catalog.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import type { CurrentUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueViolation } from "../utils/db-errors.js";
import type {
  branchBody,
  createSpecialistBody,
  serviceBody,
  updateBranchBody,
  updateServiceBody,
  updateSpecialistBody,
} from "../validators/business.validators.js";
import { accessService, MANAGE_ROLES } from "./access.service.js";
import { businessService } from "./business.service.js";
import { staffAccountService } from "./staff-account.service.js";
import { invalidateCurrentUser } from "./current-user-cache.js";
import { DEFAULT_BRANCH_WEEK, scheduleRepository } from "../repositories/schedule.repository.js";

const canSeeInactive = (user: CurrentUser | undefined, businessId: string) =>
  !!user && accessService.hasBusinessRole(user, businessId, MANAGE_ROLES);

export function serializeSpecialist(s: SpecialistWithRelations) {
  return {
    id: s.id,
    businessId: s.businessId,
    branch: s.branch,
    userId: s.userId,
    fullName: s.user.fullName,
    avatarUrl: s.photoUrl ?? s.user.avatarUrl,
    position: s.position,
    bio: s.bio,
    employmentStatus: s.employmentStatus,
    serviceIds: s.services.map((x) => x.serviceId),
  };
}

// ── Branches ──────────────────────────────────────────────────────────
export const branchService = {
  async list(businessId: string, user?: CurrentUser) {
    await businessService.requireExisting(businessId);
    return branchRepository.listByBusiness(businessId, canSeeInactive(user, businessId));
  },

  async create(user: CurrentUser, businessId: string, input: z.infer<typeof branchBody>) {
    await businessService.requireExisting(businessId);
    accessService.assertBusinessRole(user, businessId);
    return prisma.$transaction(async (tx) => {
      const branch = await branchRepository.create({ ...input, businessId }, tx);
      await scheduleRepository.replaceWeek({ branchId: branch.id, specialistId: null }, DEFAULT_BRANCH_WEEK, tx);
      return branch;
    });
  },

  async update(user: CurrentUser, branchId: string, input: z.infer<typeof updateBranchBody>) {
    const branch = await this.requireExisting(branchId);
    accessService.assertBusinessRole(user, branch.businessId);
    return branchRepository.update(branchId, input);
  },

  /** Soft delete (INACTIVE) — branches are referenced by appointments. */
  async deactivate(user: CurrentUser, branchId: string) {
    const branch = await this.requireExisting(branchId);
    accessService.assertBusinessRole(user, branch.businessId);
    await branchRepository.update(branchId, { status: "INACTIVE" });
  },

  async requireExisting(branchId: string) {
    const branch = await branchRepository.findById(branchId);
    if (!branch) throw AppError.notFound("Branch not found");
    return branch;
  },
};

// ── Services ──────────────────────────────────────────────────────────
export const catalogService = {
  async list(businessId: string, user?: CurrentUser) {
    await businessService.requireExisting(businessId);
    return serviceRepository.listByBusiness(businessId, canSeeInactive(user, businessId));
  },

  async create(user: CurrentUser, businessId: string, input: z.infer<typeof serviceBody>) {
    await businessService.requireExisting(businessId);
    accessService.assertBusinessRole(user, businessId);
    return serviceRepository.create({ ...input, businessId });
  },

  async update(user: CurrentUser, serviceId: string, input: z.infer<typeof updateServiceBody>) {
    const service = await this.requireExisting(serviceId);
    accessService.assertBusinessRole(user, service.businessId);
    return serviceRepository.update(serviceId, input);
  },

  /** Soft delete — keeps price history for existing appointments. */
  async deactivate(user: CurrentUser, serviceId: string) {
    const service = await this.requireExisting(serviceId);
    accessService.assertBusinessRole(user, service.businessId);
    await serviceRepository.update(serviceId, { isActive: false });
  },

  async requireExisting(serviceId: string) {
    const service = await serviceRepository.findById(serviceId);
    if (!service) throw AppError.notFound("Service not found");
    return service;
  },
};

// ── Specialists ───────────────────────────────────────────────────────
async function assertServicesBelong(serviceIds: string[], businessId: string) {
  if (serviceIds.length === 0) return;
  const unique = [...new Set(serviceIds)];
  if ((await serviceRepository.countForBusiness(unique, businessId)) !== unique.length) {
    throw AppError.badRequest("Some services do not belong to this business");
  }
}

async function assertBranchBelongs(branchId: string, businessId: string) {
  const branch = await branchRepository.findById(branchId);
  if (!branch || branch.businessId !== businessId) throw AppError.badRequest("Branch does not belong to this business");
}

export const specialistService = {
  async list(businessId: string, filter: { branchId?: string; serviceId?: string }, user?: CurrentUser) {
    await businessService.requireExisting(businessId);
    const items = await employeeRepository.listByBusiness(businessId, { ...filter, includeInactive: canSeeInactive(user, businessId) });
    return items.map(serializeSpecialist);
  },

  async get(specialistId: string) {
    return serializeSpecialist(await this.requireExisting(specialistId));
  },

  /**
   * Owner/manager adds a specialist by email (grants SPECIALIST role + membership).
   * Existing Slotly user → linked. No account yet → we create one (Supabase Auth +
   * profile) with a temporary password that is returned ONCE for the owner to hand over.
   */
  async create(user: CurrentUser, businessId: string, input: z.infer<typeof createSpecialistBody>) {
    await businessService.requireExisting(businessId);
    accessService.assertBusinessRole(user, businessId);
    await assertBranchBelongs(input.branchId, businessId);
    await assertServicesBelong(input.serviceIds, businessId);

    const existing = await userRepository.findByEmail(input.email);
    let newAccount: { supabaseUserId: string; temporaryPassword: string } | null = null;
    if (!existing) {
      if (!input.fullName) throw AppError.badRequest("Enter the specialist's name", [{ path: "fullName", message: "Required for a new account" }]);
      newAccount = await staffAccountService.create(input.email, input.fullName);
    }

    try {
      const created = await prisma.$transaction(async (tx) => {
        const target =
          existing ??
          (await userRepository.createWithCustomerRole({ supabaseUserId: newAccount!.supabaseUserId, email: input.email, fullName: input.fullName! }, tx));
        const employee = await employeeRepository.create(
          { userId: target.id, businessId, branchId: input.branchId, position: input.position, bio: input.bio ?? null },
          tx,
        );
        await employeeRepository.setServices(employee.id, [...new Set(input.serviceIds)], tx);
        await businessRepository.addMembership({ userId: target.id, businessId, role: input.role }, tx);
        await userRepository.grantRole(target.id, "SPECIALIST", tx);
        return { employeeId: employee.id, userId: target.id };
      });
      invalidateCurrentUser(created.userId);
      return { specialist: await this.get(created.employeeId), temporaryPassword: newAccount?.temporaryPassword ?? null };
    } catch (err) {
      // Don't leave an orphaned login behind if the profile/employment could not be saved.
      if (newAccount) await staffAccountService.remove(newAccount.supabaseUserId);
      if (isUniqueViolation(err)) throw AppError.conflict("This user already works at this branch");
      throw err;
    }
  },

  /** Managers may change everything; the specialist may edit only their own bio/photo. */
  async update(user: CurrentUser, specialistId: string, input: z.infer<typeof updateSpecialistBody>) {
    const specialist = await this.requireExisting(specialistId);
    const isManager = accessService.hasBusinessRole(user, specialist.businessId, MANAGE_ROLES);
    const isSelf = specialist.userId === user.id;
    if (!isManager && !isSelf) throw AppError.forbidden();

    const managerOnly = ["position", "branchId", "employmentStatus", "serviceIds"] as const;
    if (!isManager && managerOnly.some((key) => input[key] !== undefined)) {
      throw AppError.forbidden("Only the business owner or manager can change these fields");
    }
    if (input.branchId) await assertBranchBelongs(input.branchId, specialist.businessId);
    if (input.serviceIds) await assertServicesBelong(input.serviceIds, specialist.businessId);

    const { serviceIds, ...fields } = input;
    await prisma.$transaction(async (tx) => {
      await employeeRepository.update(specialistId, fields, tx);
      if (serviceIds) await employeeRepository.setServices(specialistId, [...new Set(serviceIds)], tx);
    });
    return this.get(specialistId);
  },

  async requireExisting(specialistId: string) {
    const specialist = await employeeRepository.findById(specialistId);
    if (!specialist) throw AppError.notFound("Specialist not found");
    return specialist;
  },
};
