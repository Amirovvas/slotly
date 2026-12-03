import { prisma } from "../config/prisma.js";
import type { AppointmentStatus } from "../generated/prisma/client.js";
import { appointmentRepository } from "../repositories/appointment.repository.js";
import { businessRepository } from "../repositories/business.repository.js";
import { reviewRepository } from "../repositories/engagement.repository.js";
import type { CurrentUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueViolation } from "../utils/db-errors.js";
import { paginated, toSkipTake, type Pagination } from "../utils/pagination.js";
import { accessService, MANAGE_ROLES } from "./access.service.js";
import { notificationService } from "./notification.service.js";

/** Verified-review rule (pure, unit-tested). Returns an error message or null. */
export function reviewEligibility(
  userId: string,
  appointment: { customerId: string; businessId: string; status: AppointmentStatus } | null,
  businessId: string,
  alreadyReviewed: boolean,
): string | null {
  if (!appointment || appointment.customerId !== userId) return "You can only review your own appointments";
  if (appointment.businessId !== businessId) return "Appointment does not belong to this business";
  if (appointment.status !== "COMPLETED") return "You can review only completed visits";
  if (alreadyReviewed) return "This appointment has already been reviewed";
  return null;
}

export const reviewService = {
  async list(businessId: string, query: Pagination) {
    const { items, total } = await reviewRepository.listByBusiness(businessId, toSkipTake(query));
    return paginated(
      items.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        reply: r.reply,
        repliedAt: r.repliedAt,
        createdAt: r.createdAt,
        author: { fullName: r.customer.fullName, avatarUrl: r.customer.avatarUrl },
        serviceName: r.appointment.service.name,
        specialistName: r.appointment.specialist.user.fullName,
        verified: true,
      })),
      total,
      query,
    );
  },

  async create(user: CurrentUser, input: { appointmentId: string; businessId: string; rating: number; comment?: string }) {
    const appointment = await appointmentRepository.findById(input.appointmentId);
    const existing = appointment ? await reviewRepository.findByAppointment(appointment.id) : null;
    const error = reviewEligibility(user.id, appointment, input.businessId, existing !== null);
    if (error) throw error.includes("already") ? AppError.conflict(error) : AppError.forbidden(error);

    try {
      const review = await prisma.$transaction(async (tx) => {
        const created = await reviewRepository.create(
          { appointmentId: input.appointmentId, businessId: input.businessId, customerId: user.id, rating: input.rating, comment: input.comment },
          tx,
        );
        const business = await businessRepository.refreshRating(input.businessId, tx);
        const managers = await businessRepository.managers(input.businessId, tx);
        await notificationService.notify(
          managers.map((m) => ({ userId: m.userId, type: "NEW_REVIEW" as const, title: `Новый отзыв ★${input.rating}`, message: `${business.name}: ${input.comment?.slice(0, 120) ?? "без комментария"}`, relatedEntityId: created.id })),
          tx,
        );
        return created;
      });
      return review;
    } catch (err) {
      if (isUniqueViolation(err)) throw AppError.conflict("This appointment has already been reviewed");
      throw err;
    }
  },

  async reply(user: CurrentUser, reviewId: string, reply: string) {
    const review = await reviewRepository.findById(reviewId);
    if (!review) throw AppError.notFound("Review not found");
    accessService.assertBusinessRole(user, review.businessId, MANAGE_ROLES);
    return reviewRepository.update(reviewId, { reply, repliedAt: new Date() });
  },
};
