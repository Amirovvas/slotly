import { pool } from "../config/db.js";
import type { Db } from "../types/db.js";
import {
  cols,
  type Favorite,
  type LoyaltyProgram,
  type LoyaltyTransaction,
  type LoyaltyTransactionType,
  type Review,
  type Waitlist,
  type WaitlistStatus,
} from "../types/models.js";
import { insertRow, updateRow } from "../utils/sql.js";

export const loyaltyRepository = {
  async programForBusiness(businessId: string, db: Db = pool) {
    const { rows } = await db.query<LoyaltyProgram>(
      `SELECT ${cols.loyaltyProgram()} FROM loyalty_programs WHERE business_id = $1`,
      [businessId],
    );
    return rows[0] ?? null;
  },

  async upsertProgram(businessId: string, data: { name: string; pointsPerUnit: number; isActive: boolean }, db: Db = pool) {
    const { rows } = await db.query<LoyaltyProgram>(
      `INSERT INTO loyalty_programs (business_id, name, points_per_unit, is_active)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (business_id) DO UPDATE
         SET name = EXCLUDED.name,
             points_per_unit = EXCLUDED.points_per_unit,
             is_active = EXCLUDED.is_active,
             updated_at = now()
       RETURNING ${cols.loyaltyProgram()}`,
      [businessId, data.name, data.pointsPerUnit, data.isActive],
    );
    return rows[0]!;
  },

  async insertOnce(
    data: { customerId: string; businessId: string; appointmentId: string; points: number; type: LoyaltyTransactionType; description: string },
    db: Db,
  ) {
    await db.query(
      `INSERT INTO loyalty_transactions (customer_id, business_id, appointment_id, points, type, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (appointment_id, type) DO NOTHING`,
      [data.customerId, data.businessId, data.appointmentId, data.points, data.type, data.description],
    );
  },

  async balance(customerId: string, businessId: string, db: Db = pool) {
    const { rows } = await db.query<{ points: number }>(
      `SELECT COALESCE(sum(points), 0)::int AS points
       FROM loyalty_transactions WHERE customer_id = $1 AND business_id = $2`,
      [customerId, businessId],
    );
    return rows[0]!.points;
  },

  async balances(customerId: string, db: Db = pool) {
    const { rows } = await db.query<{ businessId: string; businessName: string; points: number }>(
      `SELECT lt.business_id AS "businessId", b.name AS "businessName", COALESCE(sum(lt.points), 0)::int AS points
       FROM loyalty_transactions lt
       JOIN businesses b ON b.id = lt.business_id
       WHERE lt.customer_id = $1
       GROUP BY lt.business_id, b.name`,
      [customerId],
    );
    return rows;
  },

  async transactions(customerId: string, businessId: string | undefined, opts: { skip: number; take: number }, db: Db = pool) {
    const params: unknown[] = [customerId, businessId ?? null];
    const where = `WHERE lt.customer_id = $1 AND ($2::uuid IS NULL OR lt.business_id = $2)`;
    const [page, count] = await Promise.all([
      db.query<LoyaltyTransaction & { business: { id: string; name: string } }>(
        `SELECT ${cols.loyaltyTransaction("lt")}, json_build_object('id', b.id, 'name', b.name) AS business
         FROM loyalty_transactions lt
         JOIN businesses b ON b.id = lt.business_id
         ${where}
         ORDER BY lt.created_at DESC
         LIMIT $3 OFFSET $4`,
        [...params, opts.take, opts.skip],
      ),
      db.query<{ total: number }>(`SELECT count(*)::int AS total FROM loyalty_transactions lt ${where}`, params),
    ]);
    return { items: page.rows, total: count.rows[0]!.total };
  },

  async lockWallet(customerId: string, businessId: string, db: Db) {
    await db.query(`SELECT pg_advisory_xact_lock(hashtextextended($1::text, 1))`, [`${customerId}:${businessId}`]);
  },
};

export interface ReviewListItem extends Review {
  authorName: string;
  authorAvatarUrl: string | null;
  serviceName: string;
  specialistName: string;
}

export const reviewRepository = {
  async listByBusiness(businessId: string, opts: { skip: number; take: number }, db: Db = pool) {
    const [page, count] = await Promise.all([
      db.query<ReviewListItem>(
        `SELECT ${cols.review("r")},
                c.full_name AS "authorName", c.avatar_url AS "authorAvatarUrl",
                s.name AS "serviceName", su.full_name AS "specialistName"
         FROM reviews r
         JOIN users c ON c.id = r.customer_id
         JOIN appointments a ON a.id = r.appointment_id
         JOIN services s ON s.id = a.service_id
         JOIN employees e ON e.id = a.specialist_id
         JOIN users su ON su.id = e.user_id
         WHERE r.business_id = $1
         ORDER BY r.created_at DESC
         LIMIT $2 OFFSET $3`,
        [businessId, opts.take, opts.skip],
      ),
      db.query<{ total: number }>(`SELECT count(*)::int AS total FROM reviews WHERE business_id = $1`, [businessId]),
    ]);
    return { items: page.rows, total: count.rows[0]!.total };
  },

  async findById(id: string, db: Db = pool) {
    const { rows } = await db.query<Review>(`SELECT ${cols.review()} FROM reviews WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  async findByAppointment(appointmentId: string, db: Db = pool) {
    const { rows } = await db.query<Review>(`SELECT ${cols.review()} FROM reviews WHERE appointment_id = $1`, [appointmentId]);
    return rows[0] ?? null;
  },

  create: (
    data: { appointmentId: string; businessId: string; customerId: string; rating: number; comment?: string | null },
    db: Db,
  ) => insertRow<Review>(db, "reviews", data, cols.review()),

  update: async (id: string, data: { reply?: string; repliedAt?: Date }, db: Db = pool) =>
    (await updateRow<Review>(db, "reviews", id, data, cols.review()))!,
};

export interface FavoriteWithBusiness extends Favorite {
  business: {
    id: string;
    name: string;
    slug: string;
    coverUrl: string | null;
    averageRating: string;
    reviewsCount: number;
    category: { name: string; slug: string } | null;
  };
}

export const favoriteRepository = {
  async list(customerId: string, db: Db = pool) {
    const { rows } = await db.query<FavoriteWithBusiness>(
      `SELECT ${cols.favorite("f")},
              json_build_object(
                'id', b.id, 'name', b.name, 'slug', b.slug, 'coverUrl', b.cover_url,
                'averageRating', b.average_rating::text, 'reviewsCount', b.reviews_count,
                'category', CASE WHEN c.id IS NULL THEN NULL ELSE json_build_object('name', c.name, 'slug', c.slug) END
              ) AS business
       FROM favorites f
       JOIN businesses b ON b.id = f.business_id
       LEFT JOIN business_categories c ON c.id = b.category_id
       WHERE f.customer_id = $1 AND b.status = 'ACTIVE'
       ORDER BY f.created_at DESC`,
      [customerId],
    );
    return rows;
  },

  async add(customerId: string, businessId: string, db: Db = pool) {
    await db.query(
      `INSERT INTO favorites (customer_id, business_id) VALUES ($1, $2)
       ON CONFLICT (customer_id, business_id) DO NOTHING`,
      [customerId, businessId],
    );
  },

  async remove(customerId: string, businessId: string, db: Db = pool) {
    await db.query(`DELETE FROM favorites WHERE customer_id = $1 AND business_id = $2`, [customerId, businessId]);
  },
};

export interface NewWaitlistEntry {
  customerId: string;
  businessId: string;
  branchId: string;
  serviceId: string;
  specialistId: string | null;
  preferredDate: Date;
  preferredTimeStart: number;
  preferredTimeEnd: number;
}

export type WaitlistChanges = Partial<Pick<Waitlist, "status" | "offeredStartAt" | "offeredSpecialistId" | "offerExpiresAt">>;

export interface WaitlistWithRelations extends Waitlist {
  business: { id: string; name: string };
  branch: { id: string; name: string; timezone: string };
  service: { id: string; name: string };
  specialist: { id: string; user: { fullName: string } } | null;
  customer: { id: string; fullName: string };
}

export const waitlistRepository = {
  create: (data: NewWaitlistEntry, db: Db = pool) => insertRow<Waitlist>(db, "waitlist", data, cols.waitlist()),

  async findById(id: string, db: Db = pool) {
    const { rows } = await db.query<Waitlist & { business: { name: string }; service: { name: string } }>(
      `SELECT ${cols.waitlist("w")},
              json_build_object('name', b.name) AS business,
              json_build_object('name', s.name) AS service
       FROM waitlist w
       JOIN businesses b ON b.id = w.business_id
       JOIN services s ON s.id = w.service_id
       WHERE w.id = $1`,
      [id],
    );
    return rows[0] ?? null;
  },

  update: async (id: string, data: WaitlistChanges, db: Db = pool) =>
    (await updateRow<Waitlist>(db, "waitlist", id, data, cols.waitlist()))!,

  async list(filter: { statuses: WaitlistStatus[]; businessId?: string; customerId?: string }, db: Db = pool) {
    const { rows } = await db.query<WaitlistWithRelations>(
      `SELECT ${cols.waitlist("w")},
              json_build_object('id', b.id, 'name', b.name) AS business,
              json_build_object('id', br.id, 'name', br.name, 'timezone', br.timezone) AS branch,
              json_build_object('id', s.id, 'name', s.name) AS service,
              CASE WHEN e.id IS NULL THEN NULL
                   ELSE json_build_object('id', e.id, 'user', json_build_object('fullName', su.full_name)) END AS specialist,
              json_build_object('id', c.id, 'fullName', c.full_name) AS customer
       FROM waitlist w
       JOIN businesses b ON b.id = w.business_id
       JOIN branches br ON br.id = w.branch_id
       JOIN services s ON s.id = w.service_id
       LEFT JOIN employees e ON e.id = w.specialist_id
       LEFT JOIN users su ON su.id = e.user_id
       JOIN users c ON c.id = w.customer_id
       WHERE w.status = ANY($1::"WaitlistStatus"[])
         AND ($2::uuid IS NULL OR w.business_id = $2)
         AND ($3::uuid IS NULL OR w.customer_id = $3)
       ORDER BY w.created_at`,
      [filter.statuses, filter.businessId ?? null, filter.customerId ?? null],
    );
    return rows;
  },

  async findCandidate(
    filter: { branchId: string; serviceId: string; specialistId: string; date: Date; minute: number },
    db: Db = pool,
  ) {
    const { rows } = await db.query<Waitlist>(
      `SELECT ${cols.waitlist()} FROM waitlist
       WHERE status = 'WAITING'
         AND branch_id = $1 AND service_id = $2
         AND preferred_date = $3::date
         AND preferred_time_start <= $4 AND preferred_time_end > $4
         AND (specialist_id IS NULL OR specialist_id = $5)
       ORDER BY created_at
       LIMIT 1`,
      [filter.branchId, filter.serviceId, filter.date, filter.minute, filter.specialistId],
    );
    return rows[0] ?? null;
  },

  async expiredOffers(now: Date, db: Db = pool) {
    const { rows } = await db.query<{ id: string }>(
      `SELECT id FROM waitlist WHERE status = 'OFFERED' AND offer_expires_at < $1 LIMIT 500`,
      [now],
    );
    return rows;
  },

  async createHold(
    data: { specialistId: string; customerId: string; waitlistId: string; startAt: Date; endAt: Date; expiresAt: Date },
    db: Db,
  ) {
    await insertRow(db, "slot_holds", data, "id");
  },

  async deleteHoldsForWaitlist(waitlistId: string, db: Db = pool) {
    await db.query(`DELETE FROM slot_holds WHERE waitlist_id = $1`, [waitlistId]);
  },

  async deleteExpiredHolds(now: Date, db: Db = pool) {
    await db.query(`DELETE FROM slot_holds WHERE expires_at < $1`, [now]);
  },
};
