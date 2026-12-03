import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import type { Db } from "../types/db.js";

// ── Loyalty ───────────────────────────────────────────────────────────
export const loyaltyRepository = {
  programForBusiness: (businessId: string, db: Db = prisma) => db.loyaltyProgram.findUnique({ where: { businessId } }),

  upsertProgram: (businessId: string, data: { name: string; pointsPerUnit: number; isActive: boolean }, db: Db = prisma) =>
    db.loyaltyProgram.upsert({ where: { businessId }, create: { businessId, ...data }, update: data }),

  /** ON CONFLICT (appointment_id, type) DO NOTHING → a reward is never duplicated. */
  insertOnce: (data: Prisma.LoyaltyTransactionCreateManyInput, db: Db) =>
    db.loyaltyTransaction.createMany({ data: [data], skipDuplicates: true }),

  async balance(customerId: string, businessId: string, db: Db = prisma) {
    const agg = await db.loyaltyTransaction.aggregate({ where: { customerId, businessId }, _sum: { points: true } });
    return agg._sum.points ?? 0;
  },

  balances: (customerId: string, db: Db = prisma) =>
    db.loyaltyTransaction.groupBy({ by: ["businessId"], where: { customerId }, _sum: { points: true } }),

  async transactions(customerId: string, businessId: string | undefined, opts: { skip: number; take: number }, db: Db = prisma) {
    const where = { customerId, ...(businessId && { businessId }) };
    const [items, total] = await Promise.all([
      db.loyaltyTransaction.findMany({
        where,
        include: { business: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
        skip: opts.skip,
        take: opts.take,
      }),
      db.loyaltyTransaction.count({ where }),
    ]);
    return { items, total };
  },

  /** Serialise balance changes of one (customer, business) wallet. */
  lockWallet: (customerId: string, businessId: string, db: Db) =>
    db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${customerId}:${businessId}`}::text, 1))`,
};

// ── Reviews ───────────────────────────────────────────────────────────
export const reviewRepository = {
  async listByBusiness(businessId: string, opts: { skip: number; take: number }, db: Db = prisma) {
    const where = { businessId };
    const [items, total] = await Promise.all([
      db.review.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: opts.skip,
        take: opts.take,
        include: {
          customer: { select: { fullName: true, avatarUrl: true } },
          appointment: { select: { service: { select: { name: true } }, specialist: { select: { user: { select: { fullName: true } } } } } },
        },
      }),
      db.review.count({ where }),
    ]);
    return { items, total };
  },
  findById: (id: string, db: Db = prisma) => db.review.findUnique({ where: { id } }),
  findByAppointment: (appointmentId: string, db: Db = prisma) => db.review.findUnique({ where: { appointmentId } }),
  create: (data: Prisma.ReviewUncheckedCreateInput, db: Db) => db.review.create({ data }),
  update: (id: string, data: Prisma.ReviewUncheckedUpdateInput, db: Db = prisma) => db.review.update({ where: { id }, data }),
};

// ── Favorites ─────────────────────────────────────────────────────────
export const favoriteRepository = {
  list: (customerId: string, db: Db = prisma) =>
    db.favorite.findMany({
      where: { customerId, business: { status: "ACTIVE" } },
      orderBy: { createdAt: "desc" },
      include: {
        business: {
          select: { id: true, name: true, slug: true, coverUrl: true, averageRating: true, reviewsCount: true, category: { select: { name: true, slug: true } } },
        },
      },
    }),
  add: (customerId: string, businessId: string, db: Db = prisma) =>
    db.favorite.upsert({ where: { customerId_businessId: { customerId, businessId } }, create: { customerId, businessId }, update: {} }),
  remove: (customerId: string, businessId: string, db: Db = prisma) => db.favorite.deleteMany({ where: { customerId, businessId } }),
};

// ── Waitlist & slot holds ─────────────────────────────────────────────
export const waitlistRepository = {
  create: (data: Prisma.WaitlistUncheckedCreateInput, db: Db = prisma) => db.waitlist.create({ data }),
  findById: (id: string, db: Db = prisma) => db.waitlist.findUnique({ where: { id }, include: { business: { select: { name: true } }, service: { select: { name: true } } } }),
  update: (id: string, data: Prisma.WaitlistUncheckedUpdateInput, db: Db = prisma) => db.waitlist.update({ where: { id }, data }),
  list: (where: Prisma.WaitlistWhereInput, db: Db = prisma) =>
    db.waitlist.findMany({
      where,
      orderBy: { createdAt: "asc" },
      include: {
        business: { select: { id: true, name: true } },
        branch: { select: { id: true, name: true, timezone: true } },
        service: { select: { id: true, name: true } },
        specialist: { select: { id: true, user: { select: { fullName: true } } } },
        customer: { select: { id: true, fullName: true } },
      },
    }),
  /** Oldest WAITING entry matching a freed slot. */
  findCandidate: (filter: { branchId: string; serviceId: string; specialistId: string; date: Date; minute: number }, db: Db = prisma) =>
    db.waitlist.findFirst({
      where: {
        status: "WAITING",
        branchId: filter.branchId,
        serviceId: filter.serviceId,
        preferredDate: filter.date,
        preferredTimeStart: { lte: filter.minute },
        preferredTimeEnd: { gt: filter.minute },
        OR: [{ specialistId: null }, { specialistId: filter.specialistId }],
      },
      orderBy: { createdAt: "asc" },
    }),
  expiredOffers: (now: Date, db: Db = prisma) =>
    db.waitlist.findMany({ where: { status: "OFFERED", offerExpiresAt: { lt: now } }, select: { id: true }, take: 500 }),

  createHold: (data: Prisma.SlotHoldUncheckedCreateInput, db: Db) => db.slotHold.create({ data }),
  deleteHoldsForWaitlist: (waitlistId: string, db: Db = prisma) => db.slotHold.deleteMany({ where: { waitlistId } }),
  deleteExpiredHolds: (now: Date, db: Db = prisma) => db.slotHold.deleteMany({ where: { expiresAt: { lt: now } } }),
};
