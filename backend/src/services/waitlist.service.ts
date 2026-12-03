import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { employeeRepository } from "../repositories/catalog.repository.js";
import { waitlistRepository } from "../repositories/engagement.repository.js";
import type { CurrentUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";
import { addMinutes, dateToDay, dayToDate, todayIn, utcToZoned } from "../utils/time.js";
import { accessService, MANAGE_ROLES } from "./access.service.js";
import { appointmentService } from "./appointments/appointment.service.js";
import { availabilityService } from "./availability/availability.service.js";
import { notificationService } from "./notification.service.js";

/** How long a customer has to accept a freed slot. */
export const OFFER_TTL_MINUTES = 30;

export const waitlistService = {
  async join(
    user: CurrentUser,
    input: { branchId: string; serviceId: string; specialistId?: string; preferredDate: string; preferredTimeStart: number; preferredTimeEnd: number },
  ) {
    const ctx = await availabilityService.loadContext({ branchId: input.branchId, serviceId: input.serviceId, specialistId: input.specialistId });
    if (input.preferredDate < todayIn(ctx.branch.timezone)) throw AppError.badRequest("Preferred date is in the past");
    if (input.preferredTimeEnd <= input.preferredTimeStart) throw AppError.badRequest("Invalid time range");

    return waitlistRepository.create({
      customerId: user.id,
      businessId: ctx.business.id,
      branchId: ctx.branch.id,
      serviceId: ctx.service.id,
      specialistId: input.specialistId ?? null,
      preferredDate: dayToDate(input.preferredDate),
      preferredTimeStart: input.preferredTimeStart,
      preferredTimeEnd: input.preferredTimeEnd,
    });
  },

  async list(user: CurrentUser, businessId?: string) {
    const where: Prisma.WaitlistWhereInput = { status: { in: ["WAITING", "OFFERED"] } };
    if (businessId) {
      accessService.assertBusinessRole(user, businessId, MANAGE_ROLES);
      where.businessId = businessId;
    } else {
      where.customerId = user.id;
    }
    const items = await waitlistRepository.list(where);
    return items.map((w) => ({ ...w, preferredDate: dateToDay(w.preferredDate) }));
  },

  async remove(user: CurrentUser, id: string) {
    const entry = await waitlistRepository.findById(id);
    if (!entry || entry.customerId !== user.id) throw AppError.notFound("Waitlist entry not found");
    await prisma.$transaction(async (tx) => {
      await waitlistRepository.deleteHoldsForWaitlist(id, tx);
      await waitlistRepository.update(id, { status: "CANCELLED" }, tx);
    });
  },

  /**
   * A slot was freed (cancel/reschedule): offer it to the oldest matching entry.
   * The slot is held for OFFER_TTL_MINUTES; the booking is NOT created until the
   * customer accepts.
   */
  async onSlotFreed(appointment: { branchId: string; serviceId: string; specialistId: string; startAt: Date; endAt: Date; branch: { timezone: string } }, now = new Date()) {
    if (appointment.startAt <= now) return;
    const local = utcToZoned(appointment.startAt, appointment.branch.timezone);
    const candidate = await waitlistRepository.findCandidate({
      branchId: appointment.branchId,
      serviceId: appointment.serviceId,
      specialistId: appointment.specialistId,
      date: dayToDate(local.day),
      minute: local.minute,
    });
    if (!candidate) return;

    const expiresAt = addMinutes(now, OFFER_TTL_MINUTES);
    await prisma.$transaction(async (tx) => {
      await waitlistRepository.update(
        candidate.id,
        { status: "OFFERED", offeredStartAt: appointment.startAt, offeredSpecialistId: appointment.specialistId, offerExpiresAt: expiresAt },
        tx,
      );
      await waitlistRepository.createHold(
        { specialistId: appointment.specialistId, customerId: candidate.customerId, waitlistId: candidate.id, startAt: appointment.startAt, endAt: appointment.endAt, expiresAt },
        tx,
      );
      await notificationService.notify(
        [
          {
            userId: candidate.customerId,
            type: "WAITLIST_SLOT_AVAILABLE",
            title: "Освободилось время",
            message: `${local.day}, ${String(Math.floor(local.minute / 60)).padStart(2, "0")}:${String(local.minute % 60).padStart(2, "0")}. Подтвердите в течение ${OFFER_TTL_MINUTES} минут.`,
            relatedEntityId: candidate.id,
          },
        ],
        tx,
      );
    });
    logger.info({ waitlistId: candidate.id }, "Waitlist offer sent");
  },

  /** Accept an offer → regular booking flow (availability re-checked; own hold ignored). */
  async accept(user: CurrentUser, id: string, now = new Date()) {
    const entry = await waitlistRepository.findById(id);
    if (!entry || entry.customerId !== user.id) throw AppError.notFound("Waitlist entry not found");
    if (entry.status !== "OFFERED" || !entry.offeredStartAt || !entry.offeredSpecialistId) throw AppError.conflict("No active offer");
    if (!entry.offerExpiresAt || entry.offerExpiresAt < now) throw AppError.conflict("The offer has expired");

    const specialist = await employeeRepository.findById(entry.offeredSpecialistId);
    if (!specialist) throw AppError.conflict("Specialist is no longer available");

    return prisma.$transaction(async (tx) => {
      const appointment = await appointmentService.create(
        user,
        { branchId: entry.branchId, serviceId: entry.serviceId, specialistId: entry.offeredSpecialistId!, startAt: entry.offeredStartAt! },
        { holdOwnerId: user.id, tx },
      );
      await waitlistRepository.deleteHoldsForWaitlist(id, tx);
      await waitlistRepository.update(id, { status: "BOOKED" }, tx);
      return appointment;
    });
  },

  /** Job: expired offers go back to WAITING and their holds are released. */
  async expireOffers(now = new Date()) {
    const expired = await waitlistRepository.expiredOffers(now);
    for (const { id } of expired) {
      await prisma.$transaction(async (tx) => {
        await waitlistRepository.deleteHoldsForWaitlist(id, tx);
        await waitlistRepository.update(id, { status: "WAITING", offeredStartAt: null, offeredSpecialistId: null, offerExpiresAt: null }, tx);
      });
    }
    await waitlistRepository.deleteExpiredHolds(now);
    return expired.length;
  },
};
