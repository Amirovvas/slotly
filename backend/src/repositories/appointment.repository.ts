import { pool } from "../config/db.js";
import type { Db } from "../types/db.js";
import {
  cols,
  type Appointment,
  type AppointmentEvent,
  type AppointmentEventType,
  type AppointmentStatus,
} from "../types/models.js";
import { insertRow, updateRow } from "../utils/sql.js";

export const ACTIVE_STATUSES: AppointmentStatus[] = ["PENDING", "CONFIRMED"];

export interface AppointmentWithRelations extends Appointment {
  business: { id: string; name: string; slug: string; coverUrl: string | null; currency: string; cancellationWindowHours: number };
  branch: { id: string; name: string; address: string; city: string; timezone: string };
  service: { id: string; name: string; durationMinutes: number };
  specialist: { id: string; position: string; userId: string; user: { fullName: string; avatarUrl: string | null } };
  customer: { id: string; fullName: string; email: string; phone: string | null };
  review: { id: string; rating: number } | null;
}

const SELECT_WITH_RELATIONS = `
  SELECT ${cols.appointment("a")},
    json_build_object('id', b.id, 'name', b.name, 'slug', b.slug, 'coverUrl', b.cover_url,
                      'currency', b.currency, 'cancellationWindowHours', b.cancellation_window_hours) AS business,
    json_build_object('id', br.id, 'name', br.name, 'address', br.address, 'city', br.city, 'timezone', br.timezone) AS branch,
    json_build_object('id', s.id, 'name', s.name, 'durationMinutes', s.duration_minutes) AS service,
    json_build_object('id', e.id, 'position', e.position, 'userId', e.user_id,
                      'user', json_build_object('fullName', su.full_name, 'avatarUrl', su.avatar_url)) AS specialist,
    json_build_object('id', c.id, 'fullName', c.full_name, 'email', c.email, 'phone', c.phone) AS customer,
    CASE WHEN r.id IS NULL THEN NULL ELSE json_build_object('id', r.id, 'rating', r.rating) END AS review
  FROM appointments a
  JOIN businesses b ON b.id = a.business_id
  JOIN branches br ON br.id = a.branch_id
  JOIN services s ON s.id = a.service_id
  JOIN employees e ON e.id = a.specialist_id
  JOIN users su ON su.id = e.user_id
  JOIN users c ON c.id = a.customer_id
  LEFT JOIN reviews r ON r.appointment_id = a.id`;

export interface AppointmentFilter {
  statuses?: AppointmentStatus[];
  from?: Date;
  to?: Date;
  branchId?: string;
  customerId?: string;
  businessId?: string;
  specialistIds?: string[];
}

export interface NewAppointment {
  customerId: string;
  businessId: string;
  branchId: string;
  specialistId: string;
  serviceId: string;
  startAt: Date;
  endAt: Date;
  status: AppointmentStatus;
  priceAtBooking: string;
  currency: string;
  notes?: string | null;
}

export type AppointmentChanges = Partial<
  Pick<Appointment, "status" | "notes" | "cancellationReason" | "cancelledAt" | "specialistId" | "startAt" | "endAt" | "reminderSentAt">
>;

export interface NewAppointmentEvent {
  appointmentId: string;
  type: AppointmentEventType;
  fromStatus?: AppointmentStatus | null;
  toStatus?: AppointmentStatus | null;
  previousStartAt?: Date | null;
  previousEndAt?: Date | null;
  actorUserId?: string | null;
  note?: string | null;
}

function buildWhere(filter: AppointmentFilter) {
  const params: unknown[] = [];
  const conditions: string[] = [];
  const add = (sql: (placeholder: string) => string, value: unknown) => {
    params.push(value);
    conditions.push(sql(`$${params.length}`));
  };
  if (filter.statuses) add((p) => `a.status = ANY(${p}::"AppointmentStatus"[])`, filter.statuses);
  if (filter.from) add((p) => `a.start_at >= ${p}`, filter.from);
  if (filter.to) add((p) => `a.start_at < ${p}`, filter.to);
  if (filter.branchId) add((p) => `a.branch_id = ${p}`, filter.branchId);
  if (filter.customerId) add((p) => `a.customer_id = ${p}`, filter.customerId);
  if (filter.businessId) add((p) => `a.business_id = ${p}`, filter.businessId);
  if (filter.specialistIds) add((p) => `a.specialist_id = ANY(${p}::uuid[])`, filter.specialistIds);
  return { where: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "", params };
}

export const appointmentRepository = {
  async findById(id: string, db: Db = pool) {
    const { rows } = await db.query<AppointmentWithRelations>(`${SELECT_WITH_RELATIONS} WHERE a.id = $1`, [id]);
    return rows[0] ?? null;
  },

  async findBusy(specialistIds: string[], from: Date, to: Date, excludeId: string | undefined, db: Db = pool) {
    const { rows } = await db.query<{ specialistId: string; startAt: Date; endAt: Date }>(
      `SELECT specialist_id AS "specialistId", start_at AS "startAt", end_at AS "endAt"
       FROM appointments
       WHERE specialist_id = ANY($1::uuid[])
         AND status IN ('PENDING', 'CONFIRMED')
         AND start_at < $3 AND end_at > $2
         AND ($4::uuid IS NULL OR id <> $4)`,
      [specialistIds, from, to, excludeId ?? null],
    );
    return rows;
  },

  async findActiveHolds(
    specialistIds: string[],
    from: Date,
    to: Date,
    now: Date,
    exceptCustomerId: string | undefined,
    db: Db = pool,
  ) {
    const { rows } = await db.query<{ specialistId: string; startAt: Date; endAt: Date }>(
      `SELECT specialist_id AS "specialistId", start_at AS "startAt", end_at AS "endAt"
       FROM slot_holds
       WHERE specialist_id = ANY($1::uuid[])
         AND expires_at > $4
         AND start_at < $3 AND end_at > $2
         AND ($5::uuid IS NULL OR customer_id <> $5)`,
      [specialistIds, from, to, now, exceptCustomerId ?? null],
    );
    return rows;
  },

  createPlain: (data: NewAppointment, db: Db) => insertRow<Appointment>(db, "appointments", data, cols.appointment()),

  async update(id: string, data: AppointmentChanges, db: Db) {
    await updateRow(db, "appointments", id, data, "id");
    return (await this.findById(id, db))!;
  },

  async addEvent(data: NewAppointmentEvent, db: Db) {
    await insertRow(db, "appointment_events", data, "id");
  },

  async list(filter: AppointmentFilter, opts: { skip: number; take: number; order: "asc" | "desc" }, db: Db = pool) {
    const { where, params } = buildWhere(filter);
    const direction = opts.order === "asc" ? "ASC" : "DESC";
    const [page, count] = await Promise.all([
      db.query<AppointmentWithRelations>(
        `${SELECT_WITH_RELATIONS} ${where}
         ORDER BY a.start_at ${direction}
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, opts.take, opts.skip],
      ),
      db.query<{ total: number }>(`SELECT count(*)::int AS total FROM appointments a ${where}`, params),
    ]);
    return { items: page.rows, total: count.rows[0]!.total };
  },

  async events(appointmentId: string, db: Db = pool) {
    const { rows } = await db.query<AppointmentEvent>(
      `SELECT ${cols.event()} FROM appointment_events WHERE appointment_id = $1 ORDER BY created_at`,
      [appointmentId],
    );
    return rows;
  },

  async lockSpecialist(specialistId: string, db: Db) {
    await db.query(`SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))`, [specialistId]);
  },

  async markReminderSent(id: string, now: Date, db: Db) {
    const { rowCount } = await db.query(
      `UPDATE appointments SET reminder_sent_at = $2, updated_at = now() WHERE id = $1 AND reminder_sent_at IS NULL`,
      [id, now],
    );
    return { count: rowCount ?? 0 };
  },

  async dueForReminder(from: Date, to: Date, db: Db = pool) {
    const { rows } = await db.query<AppointmentWithRelations>(
      `${SELECT_WITH_RELATIONS}
       WHERE a.status IN ('PENDING', 'CONFIRMED')
         AND a.reminder_sent_at IS NULL
         AND a.start_at >= $1 AND a.start_at < $2
       LIMIT 200`,
      [from, to],
    );
    return rows;
  },
};
