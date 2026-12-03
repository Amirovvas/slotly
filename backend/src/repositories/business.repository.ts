import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import type { Db } from "../types/db.js";

export interface BusinessListFilter {
  q?: string;
  categorySlug?: string;
  city?: string;
  sort: "rating" | "newest" | "name";
  skip: number;
  take: number;
}

const listSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  logoUrl: true,
  coverUrl: true,
  averageRating: true,
  reviewsCount: true,
  currency: true,
  category: { select: { id: true, name: true, slug: true } },
  branches: {
    where: { status: "ACTIVE" },
    select: { id: true, name: true, address: true, city: true, latitude: true, longitude: true, timezone: true },
  },
  // Cheapest active service — shown on catalog cards ("от 2 500 сом") and used to query availability.
  services: {
    where: { isActive: true },
    orderBy: { price: "asc" },
    take: 1,
    select: { id: true, name: true, price: true, durationMinutes: true },
  },
} satisfies Prisma.BusinessSelect;

export const businessRepository = {
  async list(filter: BusinessListFilter, db: Db = prisma) {
    const where: Prisma.BusinessWhereInput = {
      status: "ACTIVE",
      ...(filter.categorySlug && { category: { slug: filter.categorySlug } }),
      ...(filter.city && { branches: { some: { city: { equals: filter.city, mode: "insensitive" }, status: "ACTIVE" } } }),
      ...(filter.q && {
        OR: [
          { name: { contains: filter.q, mode: "insensitive" } },
          { services: { some: { name: { contains: filter.q, mode: "insensitive" }, isActive: true } } },
        ],
      }),
    };
    const orderBy: Prisma.BusinessOrderByWithRelationInput[] =
      filter.sort === "rating"
        ? [{ averageRating: "desc" }, { reviewsCount: "desc" }]
        : filter.sort === "newest"
          ? [{ createdAt: "desc" }]
          : [{ name: "asc" }];

    const [items, total] = await Promise.all([
      db.business.findMany({ where, orderBy, skip: filter.skip, take: filter.take, select: listSelect }),
      db.business.count({ where }),
    ]);
    return { items, total };
  },

  /** Lookup by UUID or slug. */
  findByIdOrSlug: (idOrSlug: string, db: Db = prisma) =>
    db.business.findFirst({
      where: isUuid(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        branches: { where: { status: "ACTIVE" }, orderBy: { createdAt: "asc" } },
        loyaltyProgram: true,
      },
    }),

  findById: (id: string, db: Db = prisma) => db.business.findUnique({ where: { id } }),

  namesByIds: (ids: string[], db: Db = prisma) =>
    ids.length ? db.business.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, slug: true } }) : Promise.resolve([]),

  /** Customers of a business aggregated from appointments (staff "Clients" page). */
  async clients(businessId: string, q: string | undefined, opts: { skip: number; take: number }, db: Db = prisma) {
    const where: Prisma.UserWhereInput = {
      appointments: { some: { businessId } },
      ...(q && {
        OR: [
          { fullName: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { phone: { contains: q } },
        ],
      }),
    };
    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        orderBy: { fullName: "asc" },
        skip: opts.skip,
        take: opts.take,
        select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true },
      }),
      db.user.count({ where }),
    ]);
    const stats = users.length
      ? await db.appointment.groupBy({
          by: ["customerId", "status"],
          where: { businessId, customerId: { in: users.map((u) => u.id) } },
          _count: true,
          _max: { startAt: true },
        })
      : [];
    return { users, stats, total };
  },

  slugExists: async (slug: string, db: Db = prisma) => (await db.business.count({ where: { slug } })) > 0,

  create: (data: Prisma.BusinessUncheckedCreateInput, db: Db = prisma) => db.business.create({ data }),

  update: (id: string, data: Prisma.BusinessUncheckedUpdateInput, db: Db = prisma) =>
    db.business.update({ where: { id }, data }),

  addMembership: (data: { userId: string; businessId: string; role: "OWNER" | "MANAGER" | "SPECIALIST" }, db: Db = prisma) =>
    db.businessMembership.upsert({
      where: { userId_businessId: { userId: data.userId, businessId: data.businessId } },
      create: data,
      update: {},
    }),

  /** Owners and managers (notification recipients). */
  managers: (businessId: string, db: Db = prisma) =>
    db.businessMembership.findMany({ where: { businessId, role: { in: ["OWNER", "MANAGER"] } }, select: { userId: true } }),

  listCategories: (db: Db = prisma) => db.businessCategory.findMany({ orderBy: { name: "asc" } }),

  /** Distinct cities that have at least one active branch of an active studio. */
  listCities: (db: Db = prisma) =>
    db.branch.findMany({
      where: { status: "ACTIVE", business: { status: "ACTIVE" } },
      distinct: ["city"],
      select: { city: true },
      orderBy: { city: "asc" },
    }),

  findCategoryById: (id: string, db: Db = prisma) => db.businessCategory.findUnique({ where: { id } }),

  /** Recalculate cached rating after a review is created. */
  async refreshRating(businessId: string, db: Db = prisma) {
    const agg = await db.review.aggregate({ where: { businessId }, _avg: { rating: true }, _count: true });
    return db.business.update({
      where: { id: businessId },
      data: { averageRating: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewsCount: agg._count },
    });
  },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID_RE.test(value);
