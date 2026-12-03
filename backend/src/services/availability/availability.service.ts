import { prisma } from "../../config/prisma.js";
import { appointmentRepository } from "../../repositories/appointment.repository.js";
import { branchRepository, employeeRepository, serviceRepository } from "../../repositories/catalog.repository.js";
import { scheduleRepository } from "../../repositories/schedule.repository.js";
import type { Db } from "../../types/db.js";
import { AppError } from "../../utils/app-error.js";
import { addDays, dayToDate, isoWeekday, zonedToUtc } from "../../utils/time.js";
import { computeSlots, type BusyInterval, type ExceptionInput, type Slot, type WeeklyHours } from "./engine.js";

export interface AvailabilityQuery {
  branchId: string;
  serviceId: string;
  specialistId?: string;
  date: string;
}

export interface SpecialistSlots {
  specialistId: string;
  fullName: string;
  avatarUrl: string | null;
  slots: Slot[];
}

type BusyBySpecialist = (BusyInterval & { specialistId: string })[];

/** Validated context: branch, business rules, service and eligible specialists. */
async function loadBookingContext(query: Omit<AvailabilityQuery, "date">, db: Db = prisma) {
  // One parallel round trip: branch (+ business), service, and the branch specialists for
  // that service. All checks run right after, so nothing unvalidated is used.
  const [branchWithBusiness, service, specialists] = await Promise.all([
    branchRepository.findByIdWithBusiness(query.branchId, db),
    serviceRepository.findById(query.serviceId, db),
    employeeRepository.listForBranchService(query.branchId, query.serviceId, db),
  ]);
  if (!branchWithBusiness || branchWithBusiness.status !== "ACTIVE") throw AppError.notFound("Branch not found");
  const { business, ...branch } = branchWithBusiness;
  if (!service || !service.isActive || service.businessId !== branch.businessId) throw AppError.notFound("Service not found");
  if (business.status !== "ACTIVE") throw AppError.notFound("Business not found");

  const eligible = query.specialistId ? specialists.filter((sp) => sp.id === query.specialistId) : specialists;
  if (query.specialistId && eligible.length === 0) {
    throw AppError.badRequest("Specialist does not provide this service at this branch");
  }
  return { branch, business, service, specialists: eligible };
}

export type BookingContext = Awaited<ReturnType<typeof loadBookingContext>>;

export interface DaySchedule {
  date: string;
  branchDay: WeeklyHours | null;
  perSpecialist: Map<string, { hours: WeeklyHours | null; exceptions: ExceptionInput[] }>;
}

/**
 * Loads data in stages and runs the pure engine. Stages are separate so that
 * booking can read slow-changing data (context, schedule) BEFORE taking the
 * specialist lock and only re-read busy intervals inside the transaction.
 */
export const availabilityService = {
  loadContext: loadBookingContext,

  /** Working hours + exceptions for a local day (3 queries total, independent of team size). */
  async loadSchedule(ctx: BookingContext, date: string, db: Db = prisma): Promise<DaySchedule> {
    const ids = ctx.specialists.map((s) => s.id);
    const weekday = isoWeekday(date);
    const [branchHours, specialistHours, exceptions] = await Promise.all([
      scheduleRepository.branchHours(ctx.branch.id, db),
      scheduleRepository.hoursForSpecialists(ids, db),
      scheduleRepository.exceptionsForDayMany({ branchId: ctx.branch.id, specialistIds: ids, date: dayToDate(date) }, db),
    ]);
    const branchDay: WeeklyHours | null = branchHours.find((h) => h.dayOfWeek === weekday) ?? null;
    const perSpecialist = new Map<string, { hours: WeeklyHours | null; exceptions: ExceptionInput[] }>(
      ids.map((id) => {
        const own = specialistHours.filter((h) => h.specialistId === id);
        // No personal hours at all → follow branch hours (null); otherwise a missing day = day off.
        const day: WeeklyHours | null = own.length ? (own.find((h) => h.dayOfWeek === weekday) ?? { isWorking: false, startMinute: 0, endMinute: 0 }) : null;
        const ex = exceptions
          .filter((e) => e.specialistId === id || e.specialistId === null)
          .map((e): ExceptionInput => ({ scope: e.specialistId ? "SPECIALIST" : "BRANCH", type: e.type, startMinute: e.startMinute, endMinute: e.endMinute }));
        return [id, { hours: day, exceptions: ex }] as const;
      }),
    );
    return { date, branchDay, perSpecialist };
  },

  /** Active appointments + unexpired holds of the day (must be read under the specialist lock when booking). */
  async loadBusy(ctx: BookingContext, date: string, opts: { excludeAppointmentId?: string; holdOwnerId?: string; now: Date; db?: Db }): Promise<BusyBySpecialist> {
    const db = opts.db ?? prisma;
    const ids = ctx.specialists.map((s) => s.id);
    const dayStart = zonedToUtc(date, 0, ctx.branch.timezone);
    const dayEnd = zonedToUtc(addDays(date, 1), 0, ctx.branch.timezone);
    const [busy, holds] = await Promise.all([
      appointmentRepository.findBusy(ids, dayStart, dayEnd, opts.excludeAppointmentId, db),
      appointmentRepository.findActiveHolds(ids, dayStart, dayEnd, opts.now, opts.holdOwnerId, db),
    ]);
    return [...busy, ...holds];
  },

  /** Pure combination step. */
  compute(ctx: BookingContext, schedule: DaySchedule, busy: BusyBySpecialist, now: Date): SpecialistSlots[] {
    return ctx.specialists.map((s) => {
      const own = schedule.perSpecialist.get(s.id)!;
      const slots = computeSlots({
        day: schedule.date,
        timeZone: ctx.branch.timezone,
        branchHours: schedule.branchDay,
        specialistHours: own.hours,
        exceptions: own.exceptions,
        busy: busy.filter((b) => b.specialistId === s.id),
        durationMinutes: ctx.service.durationMinutes,
        bufferMinutes: ctx.business.bufferMinutes,
        stepMinutes: ctx.business.slotStepMinutes,
        minLeadMinutes: ctx.business.minLeadMinutes,
        bookingHorizonDays: ctx.business.bookingHorizonDays,
        now,
      });
      return { specialistId: s.id, fullName: s.user.fullName, avatarUrl: s.photoUrl ?? s.user.avatarUrl, slots };
    });
  },

  /** Slots per eligible specialist for a branch-local day (public GET /availability). */
  async forDay(query: AvailabilityQuery, opts: { now?: Date } = {}) {
    const now = opts.now ?? new Date();
    const ctx = await this.loadContext(query);
    const [schedule, busy] = await Promise.all([this.loadSchedule(ctx, query.date), this.loadBusy(ctx, query.date, { now })]);
    return {
      timezone: ctx.branch.timezone,
      date: query.date,
      durationMinutes: ctx.service.durationMinutes,
      specialists: this.compute(ctx, schedule, busy, now),
    };
  },
};
