import type { z } from "zod";
import { prisma } from "../config/prisma.js";
import { businessRepository } from "../repositories/business.repository.js";
import { branchRepository } from "../repositories/catalog.repository.js";
import { DEFAULT_BRANCH_WEEK, scheduleRepository } from "../repositories/schedule.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import type { CurrentUser } from "../types/auth.js";
import type { Db } from "../types/db.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueViolation } from "../utils/db-errors.js";
import { paginated, toSkipTake } from "../utils/pagination.js";
import type { createBusinessBody, listBusinessesQuery, updateBusinessBody } from "../validators/business.validators.js";
import { accessService } from "./access.service.js";
import { invalidateCurrentUser } from "./current-user-cache.js";

const translit: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

export function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .split("")
      .map((ch) => translit[ch] ?? ch)
      .join("")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "business"
  );
}

async function uniqueSlug(base: string) {
  let candidate = base;
  for (let i = 2; await businessRepository.slugExists(candidate); i++) candidate = `${base}-${i}`;
  return candidate;
}

export const businessService = {
  listCategories: () => businessRepository.listCategories(),

  /** City names for the search bar (case-insensitive duplicates collapsed). */
  async listCities() {
    const rows = await businessRepository.listCities();
    const seen = new Map<string, string>();
    for (const { city } of rows) {
      const name = city.trim();
      if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
    }
    return [...seen.values()];
  },

  async list(query: z.infer<typeof listBusinessesQuery>) {
    const { items, total } = await businessRepository.list({
      q: query.q,
      categorySlug: query.category,
      city: query.city,
      sort: query.sort,
      ...toSkipTake(query),
    });
    return paginated(items, total, query);
  },

  /** Public profile; DRAFT/ARCHIVED businesses are visible only to their staff. */
  async get(idOrSlug: string, user?: CurrentUser) {
    const business = await businessRepository.findByIdOrSlug(idOrSlug);
    if (!business) throw AppError.notFound("Business not found");
    if (business.status !== "ACTIVE" && !(user && accessService.membershipRole(user, business.id))) {
      throw AppError.notFound("Business not found");
    }
    return business;
  },

  /** Create business + first branch + OWNER membership + BUSINESS_OWNER role atomically. */
  async create(user: CurrentUser, input: z.infer<typeof createBusinessBody>) {
    if (input.categoryId && !(await businessRepository.findCategoryById(input.categoryId))) {
      throw AppError.badRequest("Unknown category");
    }
    const slug = input.slug ?? (await uniqueSlug(slugify(input.name)));

    try {
      const business = await prisma.$transaction(async (tx) => {
        const business = await businessRepository.create(
          {
            name: input.name,
            slug,
            description: input.description ?? null,
            categoryId: input.categoryId,
            logoUrl: input.logoUrl,
            coverUrl: input.coverUrl,
            currency: input.currency,
            ownerId: user.id,
          },
          tx,
        );
        const branch = await branchRepository.create({ ...input.branch, businessId: business.id }, tx);
        await scheduleRepository.replaceWeek({ branchId: branch.id, specialistId: null }, DEFAULT_BRANCH_WEEK, tx);
        await businessRepository.addMembership({ userId: user.id, businessId: business.id, role: "OWNER" }, tx);
        await userRepository.grantRole(user.id, "BUSINESS_OWNER", tx);
        return business;
      });
      // New role + membership must apply to the very next request.
      invalidateCurrentUser(user.id);
      return business;
    } catch (err) {
      if (isUniqueViolation(err)) throw AppError.conflict("Slug is already taken");
      throw err;
    }
  },

  async update(user: CurrentUser, businessId: string, input: z.infer<typeof updateBusinessBody>) {
    await this.requireExisting(businessId);
    accessService.assertBusinessRole(user, businessId);
    if (input.categoryId && !(await businessRepository.findCategoryById(input.categoryId))) {
      throw AppError.badRequest("Unknown category");
    }
    try {
      return await businessRepository.update(businessId, input);
    } catch (err) {
      if (isUniqueViolation(err)) throw AppError.conflict("Slug is already taken");
      throw err;
    }
  },

  /** Soft delete: appointment history must stay intact. Owner only. */
  async archive(user: CurrentUser, businessId: string) {
    await this.requireExisting(businessId);
    accessService.assertBusinessRole(user, businessId, ["OWNER"]);
    await businessRepository.update(businessId, { status: "ARCHIVED" });
  },

  /** Staff-only customer list with visit statistics. */
  async clients(user: CurrentUser, businessId: string, query: { q?: string; page: number; limit: number }) {
    await this.requireExisting(businessId);
    accessService.assertBusinessRole(user, businessId, ["OWNER", "MANAGER"]);
    const { users, stats, total } = await businessRepository.clients(businessId, query.q, toSkipTake(query));
    const items = users.map((u) => {
      const rows = stats.filter((s) => s.customerId === u.id);
      const completed = rows.filter((r) => r.status === "COMPLETED");
      return {
        ...u,
        visits: completed.reduce((n, r) => n + r._count, 0),
        bookings: rows.reduce((n, r) => n + r._count, 0),
        lastVisitAt: rows.reduce<Date | null>((max, r) => (r._max.startAt && (!max || r._max.startAt > max) ? r._max.startAt : max), null),
      };
    });
    return paginated(items, total, query);
  },

  async requireExisting(businessId: string, db?: Db) {
    const business = await businessRepository.findById(businessId, db);
    if (!business) throw AppError.notFound("Business not found");
    return business;
  },
};
