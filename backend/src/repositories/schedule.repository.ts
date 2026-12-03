import { prisma } from "../config/prisma.js";
import type { Prisma, ScheduleExceptionType } from "../generated/prisma/client.js";
import type { Db } from "../types/db.js";

export interface WeeklyRow {
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  isWorking: boolean;
}

/**
 * Starting week for a new branch: Mon–Sat 09:00–20:00, Sunday off. Without branch
 * hours no slot can ever be offered, so a fresh studio would be unbookable until the
 * owner found the hours editor. The owner can change it any time.
 */
export const DEFAULT_BRANCH_WEEK: WeeklyRow[] = [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
  dayOfWeek,
  startMinute: 9 * 60,
  endMinute: 20 * 60,
  isWorking: dayOfWeek !== 7,
}));

export const scheduleRepository = {
  /** Branch-level hours (specialistId null). */
  branchHours: (branchId: string, db: Db = prisma) =>
    db.workingHours.findMany({ where: { branchId, specialistId: null }, orderBy: { dayOfWeek: "asc" } }),

  specialistHours: (specialistId: string, db: Db = prisma) =>
    db.workingHours.findMany({ where: { specialistId }, orderBy: { dayOfWeek: "asc" } }),

  /** Weekly hours of several specialists in one query (availability). */
  hoursForSpecialists: (specialistIds: string[], db: Db = prisma) =>
    db.workingHours.findMany({ where: { specialistId: { in: specialistIds } } }),

  /** Exceptions of a day for a branch and several specialists in one query (availability). */
  exceptionsForDayMany: (filter: { branchId: string; specialistIds: string[]; date: Date }, db: Db = prisma) =>
    db.scheduleException.findMany({
      where: {
        date: filter.date,
        OR: [{ specialistId: { in: filter.specialistIds } }, { branchId: filter.branchId, specialistId: null }],
      },
    }),

  /** Replace the whole week atomically (call inside a transaction). */
  async replaceWeek(scope: { branchId: string; specialistId: string | null }, rows: WeeklyRow[], db: Db) {
    await db.workingHours.deleteMany({ where: { branchId: scope.branchId, specialistId: scope.specialistId } });
    if (rows.length) {
      await db.workingHours.createMany({ data: rows.map((r) => ({ ...r, ...scope })) });
    }
  },

  exceptionsForDay: (filter: { branchId: string; specialistId: string; date: Date }, db: Db = prisma) =>
    db.scheduleException.findMany({
      where: {
        date: filter.date,
        OR: [{ specialistId: filter.specialistId }, { branchId: filter.branchId, specialistId: null }],
      },
    }),

  listExceptions: (where: Prisma.ScheduleExceptionWhereInput, db: Db = prisma) =>
    db.scheduleException.findMany({ where, orderBy: [{ date: "asc" }, { startMinute: "asc" }] }),

  findException: (id: string, db: Db = prisma) =>
    db.scheduleException.findUnique({ where: { id }, include: { specialist: true, branch: true } }),

  createException: (
    data: {
      branchId?: string | null;
      specialistId?: string | null;
      date: Date;
      startMinute?: number | null;
      endMinute?: number | null;
      type: ScheduleExceptionType;
      reason?: string | null;
    },
    db: Db = prisma,
  ) => db.scheduleException.create({ data }),

  deleteException: (id: string, db: Db = prisma) => db.scheduleException.delete({ where: { id } }),
};
