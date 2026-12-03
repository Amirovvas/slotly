import { prisma } from "../config/prisma.js";
import type { Role } from "../generated/prisma/client.js";
import type { Db } from "../types/db.js";

const withAccess = {
  roles: { select: { role: true } },
  memberships: { select: { businessId: true, role: true } },
} as const;

export const userRepository = {
  findBySupabaseId: (supabaseUserId: string, db: Db = prisma) =>
    db.user.findUnique({ where: { supabaseUserId }, include: withAccess }),

  findById: (id: string, db: Db = prisma) => db.user.findUnique({ where: { id }, include: withAccess }),

  findByEmail: (email: string, db: Db = prisma) =>
    db.user.findUnique({ where: { email: email.toLowerCase() }, include: withAccess }),

  /** First sign-in: create profile with the CUSTOMER role. */
  createWithCustomerRole: (
    data: { supabaseUserId: string; email: string; fullName: string; phone?: string },
    db: Db = prisma,
  ) =>
    db.user.create({
      data: { ...data, email: data.email.toLowerCase(), roles: { create: { role: "CUSTOMER" } } },
      include: withAccess,
    }),

  update: (id: string, data: { fullName?: string; phone?: string | null; avatarUrl?: string | null }, db: Db = prisma) =>
    db.user.update({ where: { id }, data, include: withAccess }),

  /** Idempotent role grant. */
  grantRole: (userId: string, role: Role, db: Db = prisma) =>
    db.userRole.upsert({
      where: { userId_role: { userId, role } },
      create: { userId, role },
      update: {},
    }),
};

export type UserWithAccess = NonNullable<Awaited<ReturnType<typeof userRepository.findById>>>;
