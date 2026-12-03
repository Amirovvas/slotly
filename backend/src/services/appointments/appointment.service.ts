import type { z } from "zod";
import { prisma } from "../../config/prisma.js";
import type { AppointmentStatus, Prisma } from "../../generated/prisma/client.js";
import { appointmentRepository, type AppointmentWithRelations } from "../../repositories/appointment.repository.js";
import { employeeRepository } from "../../repositories/catalog.repository.js";
import type { CurrentUser } from "../../types/auth.js";
import type { Db } from "../../types/db.js";
import { AppError } from "../../utils/app-error.js";
import { isExclusionViolation } from "../../utils/db-errors.js";
import { paginated, toSkipTake } from "../../utils/pagination.js";
import { utcToZoned } from "../../utils/time.js";
import type {
  createAppointmentBody,
  listAppointmentsQuery,
  rescheduleAppointmentBody,
  updateAppointmentBody,
} from "../../validators/appointment.validators.js";
import { accessService, MANAGE_ROLES } from "../access.service.js";
import { availabilityService } from "../availability/availability.service.js";
import { businessService } from "../business.service.js";
import { loyaltyService } from "../loyalty.service.js";
import { notificationService } from "../notification.service.js";
import { waitlistService } from "../waitlist.service.js";
import { actorMaySet, canTransition, customerChangeDeadline, requiresStarted, withinCustomerWindow, type Actor } from "./rules.js";

const SLOT_TAKEN = "This time is no longer available. Please choose another slot.";

export function serializeAppointment(a: AppointmentWithRelations) {
  return {
    id: a.id,
    status: a.status,
    startAt: a.startAt,
    endAt: a.endAt,
    local: { ...utcToZoned(a.startAt, a.branch.timezone), timezone: a.branch.timezone },
    priceAtBooking: a.priceAtBooking,
    currency: a.currency,
    notes: a.notes,
    cancellationReason: a.cancellationReason,
    cancelledAt: a.cancelledAt,
    business: a.business,
    /** Customers may cancel/reschedule themselves until this moment; staff are not limited. */
    customerChangeDeadline: customerChangeDeadline(a.startAt, a.business.cancellationWindowHours),
    branch: a.branch,
    service: a.service,
    specialist: { id: a.specialist.id, position: a.specialist.position, fullName: a.specialist.user.fullName, avatarUrl: a.specialist.user.avatarUrl },
    customer: a.customer,
    reviewed: a.review !== null,
    createdAt: a.createdAt,
  };
}

/** How the current user relates to an appointment (null → no access). */
function resolveActor(user: CurrentUser, a: { customerId: string; businessId: string; specialist: { userId: string } }): Actor | null {
  const membership = accessService.membershipRole(user, a.businessId);
  if (membership === "OWNER" || membership === "MANAGER") return { kind: "STAFF", role: membership };
  if (a.specialist.userId === user.id) return { kind: "ASSIGNED_SPECIALIST" };
  if (a.customerId === user.id) return { kind: "CUSTOMER" };
  return null;
}

/**
 * Two-phase slot check. Phase 1 (outside the transaction): context + schedule.
 * Phase 2 (inside, after the specialist lock): busy intervals → exact slot.
 */
async function prepareSlotCheck(params: { branchId: string; serviceId: string; specialistId: string; startAt: Date }) {
  const ctx = await availabilityService.loadContext({ branchId: params.branchId, serviceId: params.serviceId, specialistId: params.specialistId });
  const { day } = utcToZoned(params.startAt, ctx.branch.timezone);
  const schedule = await availabilityService.loadSchedule(ctx, day);
  return { ctx, day, schedule };
}

async function assertSlotFree(
  tx: Db,
  prepared: Awaited<ReturnType<typeof prepareSlotCheck>>,
  params: { startAt: Date; excludeAppointmentId?: string; holdOwnerId?: string },
) {
  const now = new Date();
  const busy = await availabilityService.loadBusy(prepared.ctx, prepared.day, { db: tx, now, excludeAppointmentId: params.excludeAppointmentId, holdOwnerId: params.holdOwnerId });
  const slots = availabilityService.compute(prepared.ctx, prepared.schedule, busy, now)[0]?.slots ?? [];
  const slot = slots.find((s) => s.startAt.getTime() === params.startAt.getTime());
  if (!slot) throw AppError.conflict(SLOT_TAKEN);
  return slot;
}

/** Remote DBs add latency per query and concurrent bookings queue on the lock → generous limits. */
const BOOKING_TX = { maxWait: 20_000, timeout: 30_000 } as const;

export const appointmentService = {
  /**
   * Booking flow: validate → lock specialist → recompute availability →
   * insert (exclusion constraint as the final guard) →
   * notifications. Price always comes from the DB, never from the client.
   */
  async create(user: CurrentUser, input: z.infer<typeof createAppointmentBody>, opts: { holdOwnerId?: string; tx?: Db } = {}) {
    // Customers book only for themselves (staff booking on behalf of a client was removed).
    const customerId = user.id;
    const customerName = user.fullName;

    const prepared = await prepareSlotCheck(input);
    const { business, service, branch } = prepared.ctx;
    const specialist = prepared.ctx.specialists[0]!;

    const run = async (tx: Db) => {
      await appointmentRepository.lockSpecialist(input.specialistId, tx);
      const slot = await assertSlotFree(tx, prepared, { startAt: input.startAt, holdOwnerId: opts.holdOwnerId ?? customerId });

      const appointment = await appointmentRepository.createPlain(
        {
          customerId,
          businessId: business.id,
          branchId: branch.id,
          specialistId: input.specialistId,
          serviceId: service.id,
          startAt: slot.startAt,
          endAt: slot.endAt,
          status: business.autoConfirm ? "CONFIRMED" : "PENDING",
          priceAtBooking: service.price,
          currency: business.currency,
          notes: input.notes,
        },
        tx,
      );
      await appointmentRepository.addEvent({ appointmentId: appointment.id, type: "CREATED", toStatus: appointment.status, actorUserId: user.id }, tx);

      await notificationService.notify(
        [
          {
            userId: customerId,
            type: appointment.status === "CONFIRMED" ? "APPOINTMENT_CONFIRMED" : "APPOINTMENT_CREATED",
            title: appointment.status === "CONFIRMED" ? "Запись подтверждена" : "Запись создана",
            message: `${service.name} в ${business.name}, ${slot.time}`,
            relatedEntityId: appointment.id,
          },
          {
            userId: specialist.userId,
            type: "APPOINTMENT_CREATED",
            title: "Новая запись",
            message: `${customerName}: ${service.name}, ${slot.time}`,
            relatedEntityId: appointment.id,
          },
        ],
        tx,
      );
      return appointment.id;
    };

    try {
      const id = opts.tx ? await run(opts.tx) : await prisma.$transaction(run, BOOKING_TX);
      return this.getById(user, id, opts.tx);
    } catch (err) {
      if (isExclusionViolation(err)) throw AppError.conflict(SLOT_TAKEN);
      throw err;
    }
  },

  async getById(user: CurrentUser, id: string, db?: Db) {
    const appointment = await appointmentRepository.findById(id, db);
    if (!appointment || !resolveActor(user, appointment)) throw AppError.notFound("Appointment not found");
    return serializeAppointment(appointment);
  },

  async history(user: CurrentUser, id: string) {
    await this.getById(user, id);
    return appointmentRepository.events(id);
  },

  /** Lists are always scoped server-side to what the user may see. */
  async list(user: CurrentUser, query: z.infer<typeof listAppointmentsQuery>) {
    const where: Prisma.AppointmentWhereInput = {
      ...(query.status && { status: { in: query.status } }),
      ...((query.from || query.to) && { startAt: { ...(query.from && { gte: query.from }), ...(query.to && { lt: query.to }) } }),
      ...(query.branchId && { branchId: query.branchId }),
    };

    if (query.scope === "customer") {
      where.customerId = user.id;
    } else if (query.scope === "business") {
      if (!query.businessId) throw AppError.badRequest("businessId is required for scope=business");
      accessService.assertBusinessRole(user, query.businessId, MANAGE_ROLES);
      where.businessId = query.businessId;
      if (query.specialistId) where.specialistId = query.specialistId;
    } else {
      const own = await employeeRepository.findAllForUser(user.id);
      if (own.length === 0) throw AppError.forbidden();
      where.specialistId = { in: own.map((e) => e.id) };
    }

    const { items, total } = await appointmentRepository.list(where, { ...toSkipTake(query), order: query.order });
    return paginated(items.map(serializeAppointment), total, query);
  },

  /** Status change by staff / assigned specialist (customers only cancel via /cancel). */
  async update(user: CurrentUser, id: string, input: z.infer<typeof updateAppointmentBody>, now = new Date()) {
    const result = await prisma.$transaction(async (tx) => {
      const appointment = await appointmentRepository.findById(id, tx);
      if (!appointment) throw AppError.notFound("Appointment not found");
      const actor = resolveActor(user, appointment);
      if (!actor) throw AppError.notFound("Appointment not found");
      if (actor.kind === "CUSTOMER") throw AppError.forbidden("Customers can only cancel or reschedule");

      const data: Prisma.AppointmentUncheckedUpdateInput = {};
      if (input.notes !== undefined) data.notes = input.notes;

      if (input.status && input.status !== appointment.status) {
        this.assertTransition(actor, appointment.status, input.status);
        if (requiresStarted(input.status) && appointment.startAt > now) {
          throw AppError.conflict("Visit has not started yet");
        }
        data.status = input.status;
      }

      const updated = await appointmentRepository.update(id, data, tx);
      if (data.status) {
        await appointmentRepository.addEvent(
          { appointmentId: id, type: "STATUS_CHANGED", fromStatus: appointment.status, toStatus: updated.status, actorUserId: user.id },
          tx,
        );
        if (updated.status === "COMPLETED") await loyaltyService.awardForAppointment(updated, tx);
        if (updated.status === "CONFIRMED") {
          await notificationService.notify(
            [{ userId: updated.customerId, type: "APPOINTMENT_CONFIRMED", title: "Запись подтверждена", message: `${updated.service.name} в ${updated.business.name}`, relatedEntityId: id }],
            tx,
          );
        }
      }
      return updated;
    });
    return serializeAppointment(result);
  },

  assertTransition(actor: Actor, from: AppointmentStatus, to: AppointmentStatus) {
    if (!canTransition(from, to)) throw AppError.conflict(`Cannot change status from ${from} to ${to}`);
    if (!actorMaySet(actor, to)) throw AppError.forbidden();
  },

  /** Cancel: policy check → status → notify → offer slot to waitlist. */
  async cancel(user: CurrentUser, id: string, reason: string | undefined, now = new Date()) {
    const result = await prisma.$transaction(async (tx) => {
      const appointment = await appointmentRepository.findById(id, tx);
      if (!appointment) throw AppError.notFound("Appointment not found");
      const actor = resolveActor(user, appointment);
      if (!actor) throw AppError.notFound("Appointment not found");

      this.assertTransition(actor, appointment.status, "CANCELLED");
      const business = appointment.business;
      if (actor.kind === "CUSTOMER") {
        const rules = await businessService.requireExisting(business.id, tx);
        if (!withinCustomerWindow(appointment.startAt, rules.cancellationWindowHours, now)) {
          throw AppError.conflict(`Free cancellation is available up to ${rules.cancellationWindowHours} h before the visit`);
        }
      }

      const updated = await appointmentRepository.update(
        id,
        { status: "CANCELLED", cancellationReason: reason ?? null, cancelledAt: now },
        tx,
      );
      await appointmentRepository.addEvent(
        { appointmentId: id, type: "CANCELLED", fromStatus: appointment.status, toStatus: "CANCELLED", actorUserId: user.id, note: reason },
        tx,
      );

      const recipients = [updated.customerId, updated.specialist.userId].filter((uid) => uid !== user.id);
      await notificationService.notify(
        recipients.map((userId) => ({
          userId,
          type: "APPOINTMENT_CANCELLED" as const,
          title: "Запись отменена",
          message: `${updated.service.name}, ${updated.business.name}`,
          relatedEntityId: id,
        })),
        tx,
      );
      return updated;
    });

    // Outside the transaction: offer the freed slot to the waitlist (best effort).
    await waitlistService.onSlotFreed(result).catch(() => undefined);
    return serializeAppointment(result);
  },

  /** Reschedule: same availability rules (excluding this appointment), history preserved. */
  async reschedule(user: CurrentUser, id: string, input: z.infer<typeof rescheduleAppointmentBody>, now = new Date()) {
    // Phase 1 (no lock): permissions, policy and the slow-changing schedule data.
    const appointment = await appointmentRepository.findById(id);
    if (!appointment) throw AppError.notFound("Appointment not found");
    const actor = resolveActor(user, appointment);
    if (!actor) throw AppError.notFound("Appointment not found");
    if (appointment.status !== "PENDING" && appointment.status !== "CONFIRMED") {
      throw AppError.conflict("Only upcoming appointments can be rescheduled");
    }
    if (actor.kind !== "STAFF" && input.specialistId && input.specialistId !== appointment.specialistId) {
      throw AppError.forbidden("Only managers can reassign the specialist");
    }
    if (actor.kind === "CUSTOMER") {
      const rules = await businessService.requireExisting(appointment.businessId);
      if (!withinCustomerWindow(appointment.startAt, rules.cancellationWindowHours, now)) {
        throw AppError.conflict(`Rescheduling is available up to ${rules.cancellationWindowHours} h before the visit`);
      }
    }
    const specialistId = input.specialistId ?? appointment.specialistId;
    const prepared = await prepareSlotCheck({ branchId: appointment.branchId, serviceId: appointment.serviceId, specialistId, startAt: input.startAt });

    try {
      const result = await prisma.$transaction(async (tx) => {
        // Phase 2 (locked): re-check state, busy intervals, then write.
        await appointmentRepository.lockSpecialist(specialistId, tx);
        const current = await appointmentRepository.findById(id, tx);
        if (!current || (current.status !== "PENDING" && current.status !== "CONFIRMED") || current.startAt.getTime() !== appointment.startAt.getTime()) {
          throw AppError.conflict("The appointment was changed meanwhile. Please reload.");
        }
        const slot = await assertSlotFree(tx, prepared, { startAt: input.startAt, excludeAppointmentId: id, holdOwnerId: appointment.customerId });

        const updated = await appointmentRepository.update(id, { specialistId, startAt: slot.startAt, endAt: slot.endAt, reminderSentAt: null }, tx);
        await appointmentRepository.addEvent(
          { appointmentId: id, type: "RESCHEDULED", previousStartAt: appointment.startAt, previousEndAt: appointment.endAt, actorUserId: user.id },
          tx,
        );
        const recipients = [updated.customerId, updated.specialist.userId, appointment.specialist.userId].filter(
          (uid, i, all) => uid !== user.id && all.indexOf(uid) === i,
        );
        await notificationService.notify(
          recipients.map((userId) => ({
            userId,
            type: "APPOINTMENT_RESCHEDULED" as const,
            title: "Запись перенесена",
            message: `${updated.service.name}: новое время ${slot.time}`,
            relatedEntityId: id,
          })),
          tx,
        );
        return updated;
      }, BOOKING_TX);

      await waitlistService.onSlotFreed(appointment).catch(() => undefined);
      return serializeAppointment(result);
    } catch (err) {
      if (isExclusionViolation(err)) throw AppError.conflict(SLOT_TAKEN);
      throw err;
    }
  },
};
