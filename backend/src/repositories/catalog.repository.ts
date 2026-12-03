import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import type { Db } from "../types/db.js";

/** Branches, services, specialists (employees) and their assignments. */

const specialistInclude = {
  user: { select: { id: true, fullName: true, avatarUrl: true } },
  branch: { select: { id: true, name: true, timezone: true } },
  services: { select: { serviceId: true } },
} satisfies Prisma.EmployeeInclude;

export const branchRepository = {
  listByBusiness: (businessId: string, includeInactive: boolean, db: Db = prisma) =>
    db.branch.findMany({
      where: { businessId, ...(includeInactive ? {} : { status: "ACTIVE" }) },
      orderBy: { createdAt: "asc" },
    }),
  findById: (id: string, db: Db = prisma) => db.branch.findUnique({ where: { id } }),
  /** Branch + its business in one query (relationJoins). */
  findByIdWithBusiness: (id: string, db: Db = prisma) => db.branch.findUnique({ where: { id }, include: { business: true } }),
  create: (data: Prisma.BranchUncheckedCreateInput, db: Db = prisma) => db.branch.create({ data }),
  update: (id: string, data: Prisma.BranchUncheckedUpdateInput, db: Db = prisma) => db.branch.update({ where: { id }, data }),
};

export const serviceRepository = {
  listByBusiness: (businessId: string, includeInactive: boolean, db: Db = prisma) =>
    db.service.findMany({
      where: { businessId, ...(includeInactive ? {} : { isActive: true }) },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
  findById: (id: string, db: Db = prisma) => db.service.findUnique({ where: { id } }),
  create: (data: Prisma.ServiceUncheckedCreateInput, db: Db = prisma) => db.service.create({ data }),
  update: (id: string, data: Prisma.ServiceUncheckedUpdateInput, db: Db = prisma) => db.service.update({ where: { id }, data }),
  countForBusiness: (ids: string[], businessId: string, db: Db = prisma) =>
    db.service.count({ where: { id: { in: ids }, businessId } }),
};

export const employeeRepository = {
  listByBusiness: (businessId: string, filter: { branchId?: string; serviceId?: string; includeInactive?: boolean }, db: Db = prisma) =>
    db.employee.findMany({
      where: {
        businessId,
        ...(filter.includeInactive ? {} : { employmentStatus: "ACTIVE" }),
        ...(filter.branchId && { branchId: filter.branchId }),
        ...(filter.serviceId && { services: { some: { serviceId: filter.serviceId } } }),
      },
      include: specialistInclude,
      orderBy: { createdAt: "asc" },
    }),

  /** Active specialists of a branch who provide a service (an employee belongs to exactly one branch). */
  listForBranchService: (branchId: string, serviceId: string, db: Db = prisma) =>
    db.employee.findMany({
      where: { branchId, employmentStatus: "ACTIVE", services: { some: { serviceId } } },
      include: specialistInclude,
      orderBy: { createdAt: "asc" },
    }),

  findById: (id: string, db: Db = prisma) => db.employee.findUnique({ where: { id }, include: specialistInclude }),

  findActiveForUser: (userId: string, businessId: string, db: Db = prisma) =>
    db.employee.findFirst({ where: { userId, businessId, employmentStatus: "ACTIVE" }, select: { id: true, branchId: true } }),

  findAllForUser: (userId: string, db: Db = prisma) =>
    db.employee.findMany({ where: { userId, employmentStatus: "ACTIVE" }, select: { id: true, businessId: true, branchId: true, position: true } }),

  create: (data: Prisma.EmployeeUncheckedCreateInput, db: Db = prisma) =>
    db.employee.create({ data, include: specialistInclude }),

  update: (id: string, data: Prisma.EmployeeUncheckedUpdateInput, db: Db = prisma) =>
    db.employee.update({ where: { id }, data, include: specialistInclude }),

  /** Replace the specialist's service assignments. */
  async setServices(specialistId: string, serviceIds: string[], db: Db = prisma) {
    await db.specialistService.deleteMany({ where: { specialistId, serviceId: { notIn: serviceIds } } });
    if (serviceIds.length) {
      await db.specialistService.createMany({
        data: serviceIds.map((serviceId) => ({ specialistId, serviceId })),
        skipDuplicates: true,
      });
    }
  },

  providesService: async (specialistId: string, serviceId: string, db: Db = prisma) =>
    (await db.specialistService.count({ where: { specialistId, serviceId } })) > 0,
};

export type SpecialistWithRelations = NonNullable<Awaited<ReturnType<typeof employeeRepository.findById>>>;
