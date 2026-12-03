import { prisma } from "../config/prisma.js";
import type { AppointmentStatus, Prisma } from "../generated/prisma/client.js";
import type { Db } from "../types/db.js";

export const ACTIVE_STATUSES: AppointmentStatus[] = ["PENDING", "CONFIRMED"];

export const appointmentInclude = {
  business: { select: { id: true, name: true, slug: true, coverUrl: true, currency: true, cancellationWindowHours: true } },
  branch: { select: { id: true, name: true, address: true, city: true, timezone: true } },
  service: { select: { id: true, name: true, durationMinutes: true } },
  specialist: { select: { id: true, position: true, userId: true, user: { select: { fullName: true, avatarUrl: true } } } },
  customer: { select: { id: true, fullName: true, email: true, phone: true } },
  review: { select: { id: true, rating: true } },
} satisfies Prisma.AppointmentInclude;

export type AppointmentWithRelations = Prisma.AppointmentGetPayload<{ include: typeof appointmentInclude }>;

export const appointmentRepository = {
  findById: (id: string, db: Db = prisma) => db.appointment.findUnique({ where: { id }, include: appointmentInclude }),

  /** Active appointments of the given specialists overlapping [from, to). */
  findBusy: (specialistIds: string[], from: Date, to: Date, excludeId: string | undefined, db: Db = prisma) =>
    db.appointment.findMany({
      where: {
        specialistId: { in: specialistIds },
        status: { in: ACTIVE_STATUSES },
        startAt: { lt: to },
        endAt: { gt: from },
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { specialistId: true, startAt: true, endAt: true },
    }),

  /** Unexpired slot holds (waitlist offers) overlapping [from, to). */
  findActiveHolds: (specialistIds: string[], from: Date, to: Date, now: Date, exceptCustomerId: string | undefined, db: Db = prisma) =>
    db.slotHold.findMany({
      where: {
        specialistId: { in: specialistIds },
        expiresAt: { gt: now },
        startAt: { lt: to },
        endAt: { gt: from },
        ...(exceptCustomerId && { customerId: { not: exceptCustomerId } }),
      },
      select: { specialistId: true, startAt: true, endAt: true },
    }),

  create: (data: Prisma.AppointmentUncheckedCreateInput, db: Db) =>
    db.appointment.create({ data, include: appointmentInclude }),

  /** Insert without relation loading — one round trip inside the booking transaction. */
  createPlain: (data: Prisma.AppointmentUncheckedCreateInput, db: Db) => db.appointment.create({ data }),

  update: (id: string, data: Prisma.AppointmentUncheckedUpdateInput, db: Db) =>
    db.appointment.update({ where: { id }, data, include: appointmentInclude }),

  addEvent: (data: Prisma.AppointmentEventUncheckedCreateInput, db: Db) => db.appointmentEvent.create({ data }),

  async list(where: Prisma.AppointmentWhereInput, opts: { skip: number; take: number; order: "asc" | "desc" }, db: Db = prisma) {
    const [items, total] = await Promise.all([
      db.appointment.findMany({ where, include: appointmentInclude, orderBy: { startAt: opts.order }, skip: opts.skip, take: opts.take }),
      db.appointment.count({ where }),
    ]);
    return { items, total };
  },

  events: (appointmentId: string, db: Db = prisma) =>
    db.appointmentEvent.findMany({ where: { appointmentId }, orderBy: { createdAt: "asc" } }),

  /** Serialise booking attempts per specialist within a transaction. */
  lockSpecialist: (specialistId: string, db: Db) =>
    db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${specialistId}::text, 0))`,

  /** Conditional update — returns count 0 if another worker already sent it. */
  markReminderSent: (id: string, now: Date, db: Db) =>
    db.appointment.updateMany({ where: { id, reminderSentAt: null }, data: { reminderSentAt: now } }),

  /** Upcoming appointments needing a reminder (for the reminder job). */
  dueForReminder: (from: Date, to: Date, db: Db = prisma) =>
    db.appointment.findMany({
      where: { status: { in: ACTIVE_STATUSES }, reminderSentAt: null, startAt: { gte: from, lt: to } },
      include: appointmentInclude,
      take: 200,
    }),
};
