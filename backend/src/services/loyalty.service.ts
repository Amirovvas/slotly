import type { Prisma } from "../generated/prisma/client.js";
import { businessRepository } from "../repositories/business.repository.js";
import { loyaltyRepository } from "../repositories/engagement.repository.js";
import type { CurrentUser } from "../types/auth.js";
import type { Db } from "../types/db.js";
import { paginated, toSkipTake, type Pagination } from "../utils/pagination.js";
import { accessService } from "./access.service.js";

/** Points for a paid amount: floor(amount × pointsPerUnit / 100). Pure. */
export const pointsFor = (amount: number, pointsPerUnit: number) => Math.max(0, Math.floor((amount * pointsPerUnit) / 100));

/** Append-only ledger; balance = SUM(points). */
export const loyaltyService = {
  /** Called in the transaction that marks an appointment COMPLETED. Idempotent per appointment. */
  async awardForAppointment(
    appointment: { id: string; customerId: string; businessId: string; priceAtBooking: Prisma.Decimal; service: { name: string } },
    db: Db,
  ) {
    const program = await loyaltyRepository.programForBusiness(appointment.businessId, db);
    if (!program?.isActive) return;
    const points = pointsFor(Number(appointment.priceAtBooking), Number(program.pointsPerUnit));
    if (points === 0) return;
    await loyaltyRepository.insertOnce(
      {
        customerId: appointment.customerId,
        businessId: appointment.businessId,
        appointmentId: appointment.id,
        points,
        type: "EARN",
        description: `Визит: ${appointment.service.name}`,
      },
      db,
    );
  },

  async balances(user: CurrentUser) {
    const rows = await loyaltyRepository.balances(user.id);
    return Promise.all(
      rows.map(async (r) => {
        const business = await businessRepository.findById(r.businessId);
        return { businessId: r.businessId, businessName: business?.name ?? "", points: r._sum.points ?? 0 };
      }),
    );
  },

  async transactions(user: CurrentUser, query: Pagination & { businessId?: string }) {
    const { items, total } = await loyaltyRepository.transactions(user.id, query.businessId, toSkipTake(query));
    return paginated(items, total, query);
  },

  async getProgram(businessId: string) {
    return loyaltyRepository.programForBusiness(businessId);
  },

  async upsertProgram(user: CurrentUser, businessId: string, data: { name: string; pointsPerUnit: number; isActive: boolean }) {
    accessService.assertBusinessRole(user, businessId);
    return loyaltyRepository.upsertProgram(businessId, data);
  },
};
