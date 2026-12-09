import { pool } from "../config/db.js";
import type { Db } from "../types/db.js";
import { cols, type ScheduleException, type ScheduleExceptionType, type WorkingHours } from "../types/models.js";
import { insertRow } from "../utils/sql.js";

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
  async branchHours(branchId: string, db: Db = pool) {
    const { rows } = await db.query<WorkingHours>(
      `SELECT ${cols.workingHours()} FROM working_hours
       WHERE branch_id = $1 AND specialist_id IS NULL ORDER BY day_of_week`,
      [branchId],
    );
    return rows;
  },

  async specialistHours(specialistId: string, db: Db = pool) {
    const { rows } = await db.query<WorkingHours>(
      `SELECT ${cols.workingHours()} FROM working_hours WHERE specialist_id = $1 ORDER BY day_of_week`,
      [specialistId],
    );
    return rows;
  },

  async hoursForSpecialists(specialistIds: string[], db: Db = pool) {
    const { rows } = await db.query<WorkingHours>(
      `SELECT ${cols.workingHours()} FROM working_hours WHERE specialist_id = ANY($1::uuid[])`,
      [specialistIds],
    );
    return rows;
  },

  async exceptionsForDayMany(filter: { branchId: string; specialistIds: string[]; date: Date }, db: Db = pool) {
    const { rows } = await db.query<ScheduleException>(
      `SELECT ${cols.exception()} FROM schedule_exceptions
       WHERE date = $1::date
         AND (specialist_id = ANY($2::uuid[]) OR (branch_id = $3 AND specialist_id IS NULL))`,
      [filter.date, filter.specialistIds, filter.branchId],
    );
    return rows;
  },

  async replaceWeek(scope: { branchId: string; specialistId: string | null }, rows: WeeklyRow[], db: Db) {
    await db.query(
      `DELETE FROM working_hours WHERE branch_id = $1 AND specialist_id IS NOT DISTINCT FROM $2::uuid`,
      [scope.branchId, scope.specialistId],
    );
    if (rows.length) {
      await db.query(
        `INSERT INTO working_hours (branch_id, specialist_id, day_of_week, start_minute, end_minute, is_working)
         SELECT $1, $2::uuid, * FROM unnest($3::smallint[], $4::smallint[], $5::smallint[], $6::boolean[])`,
        [
          scope.branchId,
          scope.specialistId,
          rows.map((r) => r.dayOfWeek),
          rows.map((r) => r.startMinute),
          rows.map((r) => r.endMinute),
          rows.map((r) => r.isWorking),
        ],
      );
    }
  },

  async listExceptions(filter: { specialistId: string; from?: Date; to?: Date }, db: Db = pool) {
    const { rows } = await db.query<ScheduleException>(
      `SELECT ${cols.exception()} FROM schedule_exceptions
       WHERE specialist_id = $1
         AND ($2::date IS NULL OR date >= $2::date)
         AND ($3::date IS NULL OR date <= $3::date)
       ORDER BY date, start_minute`,
      [filter.specialistId, filter.from ?? null, filter.to ?? null],
    );
    return rows;
  },

  async findException(id: string, db: Db = pool) {
    const { rows } = await db.query<
      ScheduleException & {
        specialist: { userId: string; businessId: string } | null;
        branch: { businessId: string } | null;
      }
    >(
      `SELECT ${cols.exception("x")},
              CASE WHEN e.id IS NULL THEN NULL
                   ELSE json_build_object('userId', e.user_id, 'businessId', e.business_id) END AS specialist,
              CASE WHEN br.id IS NULL THEN NULL
                   ELSE json_build_object('businessId', br.business_id) END AS branch
       FROM schedule_exceptions x
       LEFT JOIN employees e ON e.id = x.specialist_id
       LEFT JOIN branches br ON br.id = x.branch_id
       WHERE x.id = $1`,
      [id],
    );
    return rows[0] ?? null;
  },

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
    db: Db = pool,
  ) => insertRow<ScheduleException>(db, "schedule_exceptions", data, cols.exception()),

  async deleteException(id: string, db: Db = pool) {
    await db.query(`DELETE FROM schedule_exceptions WHERE id = $1`, [id]);
  },
};
