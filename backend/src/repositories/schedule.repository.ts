import { prisma } from "../config/prisma.js";
import type { Prisma, ScheduleExceptionType } from "../generated/prisma/client.js";
import type { Db } from "../types/db.js";

export interface WeeklyRow {
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  isWorking: boolean;
}

export const DEFAULT_BRANCH_WEEK: WeeklyRow[] = [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
  dayOfWeek,
  startMinute: 9 * 60,
  endMinute: 20 * 60,
  isWorking: dayOfWeek !== 7,
}));

export const scheduleRepository = {
  branchHours: (branchId: string, db: Db = prisma) =>
    db.workingHours.findMany({ where: { branchId, specialistId: null }, orderBy: { dayOfWeek: "asc" } }),

  specialistHours: (specialistId: string, db: Db = prisma) =>
    db.workingHours.findMany({ where: { specialistId }, orderBy: { dayOfWeek: "asc" } }),

  hoursForSpecialists: (specialistIds: string[], db: Db = prisma) =>
    db.workingHours.findMany({ where: { specialistId: { in: specialistIds } } }),

  exceptionsForDayMany: (filter: { branchId: string; specialistIds: string[]; date: Date }, db: Db = prisma) =>
    db.scheduleException.findMany({
      where: {
        date: filter.date,
        OR: [{ specialistId: { in: filter.specialistIds } }, { branchId: filter.branchId, specialistId: null }],
      },
    }),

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
