import type { z } from "zod";
import { prisma } from "../config/prisma.js";
import { scheduleRepository } from "../repositories/schedule.repository.js";
import type { CurrentUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";
import { dateToDay, dayToDate, minuteToHhmm } from "../utils/time.js";
import type { exceptionsQuery, scheduleExceptionBody, weeklyHoursBody } from "../validators/business.validators.js";
import { accessService } from "./access.service.js";
import { branchService, specialistService } from "./catalog.service.js";

type WeekInput = z.infer<typeof weeklyHoursBody>;

const toRows = (input: WeekInput) =>
  input.days.map((d) => ({
    dayOfWeek: d.dayOfWeek,
    isWorking: d.isWorking,
    // Non-working days keep a harmless placeholder range to satisfy the DB check.
    startMinute: d.isWorking ? d.start! : 0,
    endMinute: d.isWorking ? d.end! : 1,
  }));

const serializeWeek = (rows: { dayOfWeek: number; isWorking: boolean; startMinute: number; endMinute: number }[]) =>
  rows.map((r) => ({
    dayOfWeek: r.dayOfWeek,
    isWorking: r.isWorking,
    start: r.isWorking ? minuteToHhmm(r.startMinute) : null,
    end: r.isWorking ? minuteToHhmm(r.endMinute) : null,
  }));

const serializeException = (e: { id: string; type: string; date: Date; startMinute: number | null; endMinute: number | null; reason: string | null; branchId: string | null; specialistId: string | null }) => ({
  id: e.id,
  type: e.type,
  date: dateToDay(e.date),
  start: e.startMinute === null ? null : minuteToHhmm(e.startMinute),
  end: e.endMinute === null ? null : minuteToHhmm(e.endMinute),
  reason: e.reason,
  branchId: e.branchId,
  specialistId: e.specialistId,
});

/**
 * Weekly hours and exceptions. Branch hours: owner/manager. Specialist hours,
 * breaks and days off: owner/manager or the specialist themself.
 * Note: changing hours never cancels existing appointments — those stay valid.
 */
export const scheduleService = {
  async getBranchHours(branchId: string) {
    await branchService.requireExisting(branchId);
    return serializeWeek(await scheduleRepository.branchHours(branchId));
  },

  async setBranchHours(user: CurrentUser, branchId: string, input: WeekInput) {
    const branch = await branchService.requireExisting(branchId);
    accessService.assertBusinessRole(user, branch.businessId);
    await prisma.$transaction((tx) => scheduleRepository.replaceWeek({ branchId, specialistId: null }, toRows(input), tx));
    return this.getBranchHours(branchId);
  },

  async getSpecialistHours(specialistId: string) {
    await specialistService.requireExisting(specialistId);
    return serializeWeek(await scheduleRepository.specialistHours(specialistId));
  },

  async setSpecialistHours(user: CurrentUser, specialistId: string, input: WeekInput) {
    const specialist = await specialistService.requireExisting(specialistId);
    accessService.assertCanManageSpecialist(user, specialist);
    await prisma.$transaction((tx) =>
      scheduleRepository.replaceWeek({ branchId: specialist.branchId, specialistId }, toRows(input), tx),
    );
    return this.getSpecialistHours(specialistId);
  },

  async listSpecialistExceptions(specialistId: string, query: z.infer<typeof exceptionsQuery>) {
    await specialistService.requireExisting(specialistId);
    const rows = await scheduleRepository.listExceptions({
      specialistId,
      ...((query.from || query.to) && { date: { ...(query.from && { gte: dayToDate(query.from) }), ...(query.to && { lte: dayToDate(query.to) }) } }),
    });
    return rows.map(serializeException);
  },

  async addSpecialistException(user: CurrentUser, specialistId: string, input: z.infer<typeof scheduleExceptionBody>) {
    const specialist = await specialistService.requireExisting(specialistId);
    accessService.assertCanManageSpecialist(user, specialist);
    const created = await scheduleRepository.createException({
      specialistId,
      date: dayToDate(input.date),
      type: input.type,
      startMinute: input.start ?? null,
      endMinute: input.end ?? null,
      reason: input.reason ?? null,
    });
    return serializeException(created);
  },

  async addBranchException(user: CurrentUser, branchId: string, input: z.infer<typeof scheduleExceptionBody>) {
    const branch = await branchService.requireExisting(branchId);
    accessService.assertBusinessRole(user, branch.businessId);
    const created = await scheduleRepository.createException({
      branchId,
      date: dayToDate(input.date),
      type: input.type,
      startMinute: input.start ?? null,
      endMinute: input.end ?? null,
      reason: input.reason ?? null,
    });
    return serializeException(created);
  },

  async deleteException(user: CurrentUser, id: string) {
    const exception = await scheduleRepository.findException(id);
    if (!exception) throw AppError.notFound("Schedule exception not found");
    if (exception.specialist) accessService.assertCanManageSpecialist(user, exception.specialist);
    else if (exception.branch) accessService.assertBusinessRole(user, exception.branch.businessId);
    await scheduleRepository.deleteException(id);
  },
};
