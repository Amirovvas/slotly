import { pool } from "../config/db.js";
import type { Db } from "../types/db.js";
import { cols, type Branch, type Business, type Employee, type Service } from "../types/models.js";
import { insertRow, updateRow } from "../utils/sql.js";

type Writable<T> = Partial<Omit<T, "id" | "createdAt" | "updatedAt">>;

type Coordinate = number | string | null;
export type BranchChanges = Omit<Writable<Branch>, "latitude" | "longitude"> & { latitude?: Coordinate; longitude?: Coordinate };
export type NewBranch = Pick<Branch, "businessId" | "name" | "address" | "city"> & BranchChanges;
export type NewService = Pick<Service, "businessId" | "name" | "durationMinutes"> & { price: number | string } & Omit<Writable<Service>, "price">;
export type ServiceChanges = Omit<Writable<Service>, "price"> & { price?: number | string };
export type NewEmployee = Pick<Employee, "userId" | "businessId" | "branchId" | "position"> & Writable<Employee>;

export const branchRepository = {
  async listByBusiness(businessId: string, includeInactive: boolean, db: Db = pool) {
    const { rows } = await db.query<Branch>(
      `SELECT ${cols.branch()} FROM branches
       WHERE business_id = $1 ${includeInactive ? "" : "AND status = 'ACTIVE'"}
       ORDER BY created_at`,
      [businessId],
    );
    return rows;
  },

  async findById(id: string, db: Db = pool) {
    const { rows } = await db.query<Branch>(`SELECT ${cols.branch()} FROM branches WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  async findByIdWithBusiness(id: string, db: Db = pool) {
    const branch = await this.findById(id, db);
    if (!branch) return null;
    const { rows } = await db.query<Business>(`SELECT ${cols.business()} FROM businesses WHERE id = $1`, [branch.businessId]);
    return { ...branch, business: rows[0]! };
  },

  create: (data: NewBranch, db: Db = pool) => insertRow<Branch>(db, "branches", data, cols.branch()),

  update: async (id: string, data: BranchChanges, db: Db = pool) => (await updateRow<Branch>(db, "branches", id, data, cols.branch()))!,
};

export const serviceRepository = {
  async listByBusiness(businessId: string, includeInactive: boolean, db: Db = pool) {
    const { rows } = await db.query<Service>(
      `SELECT ${cols.service()} FROM services
       WHERE business_id = $1 ${includeInactive ? "" : "AND is_active"}
       ORDER BY category, name`,
      [businessId],
    );
    return rows;
  },

  async findById(id: string, db: Db = pool) {
    const { rows } = await db.query<Service>(`SELECT ${cols.service()} FROM services WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  create: (data: NewService, db: Db = pool) => insertRow<Service>(db, "services", data, cols.service()),

  update: async (id: string, data: ServiceChanges, db: Db = pool) => (await updateRow<Service>(db, "services", id, data, cols.service()))!,

  async countForBusiness(ids: string[], businessId: string, db: Db = pool) {
    const { rows } = await db.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM services WHERE id = ANY($1::uuid[]) AND business_id = $2`,
      [ids, businessId],
    );
    return rows[0]!.total;
  },
};

export interface SpecialistWithRelations extends Employee {
  user: { id: string; fullName: string; avatarUrl: string | null };
  branch: { id: string; name: string; timezone: string };
  services: { serviceId: string }[];
}

const SELECT_SPECIALIST = `
  SELECT ${cols.employee("e")},
    json_build_object('id', u.id, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) AS "user",
    json_build_object('id', br.id, 'name', br.name, 'timezone', br.timezone) AS branch,
    COALESCE(
      (SELECT json_agg(json_build_object('serviceId', ss.service_id)) FROM specialist_services ss WHERE ss.specialist_id = e.id),
      '[]'
    ) AS services
  FROM employees e
  JOIN users u ON u.id = e.user_id
  JOIN branches br ON br.id = e.branch_id`;

export const employeeRepository = {
  async listByBusiness(
    businessId: string,
    filter: { branchId?: string; serviceId?: string; includeInactive?: boolean },
    db: Db = pool,
  ) {
    const params: unknown[] = [businessId];
    const conditions = ["e.business_id = $1"];
    if (!filter.includeInactive) conditions.push("e.employment_status = 'ACTIVE'");
    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`e.branch_id = $${params.length}`);
    }
    if (filter.serviceId) {
      params.push(filter.serviceId);
      conditions.push(`EXISTS (SELECT 1 FROM specialist_services ss WHERE ss.specialist_id = e.id AND ss.service_id = $${params.length})`);
    }
    const { rows } = await db.query<SpecialistWithRelations>(
      `${SELECT_SPECIALIST} WHERE ${conditions.join(" AND ")} ORDER BY e.created_at`,
      params,
    );
    return rows;
  },

  async listForBranchService(branchId: string, serviceId: string, db: Db = pool) {
    const { rows } = await db.query<SpecialistWithRelations>(
      `${SELECT_SPECIALIST}
       WHERE e.branch_id = $1 AND e.employment_status = 'ACTIVE'
         AND EXISTS (SELECT 1 FROM specialist_services ss WHERE ss.specialist_id = e.id AND ss.service_id = $2)
       ORDER BY e.created_at`,
      [branchId, serviceId],
    );
    return rows;
  },

  async findById(id: string, db: Db = pool) {
    const { rows } = await db.query<SpecialistWithRelations>(`${SELECT_SPECIALIST} WHERE e.id = $1`, [id]);
    return rows[0] ?? null;
  },

  async findActiveForUser(userId: string, businessId: string, db: Db = pool) {
    const { rows } = await db.query<{ id: string; branchId: string }>(
      `SELECT id, branch_id AS "branchId" FROM employees
       WHERE user_id = $1 AND business_id = $2 AND employment_status = 'ACTIVE'
       LIMIT 1`,
      [userId, businessId],
    );
    return rows[0] ?? null;
  },

  async findAllForUser(userId: string, db: Db = pool) {
    const { rows } = await db.query<{ id: string; businessId: string; branchId: string; position: string }>(
      `SELECT id, business_id AS "businessId", branch_id AS "branchId", position
       FROM employees WHERE user_id = $1 AND employment_status = 'ACTIVE'`,
      [userId],
    );
    return rows;
  },

  async create(data: NewEmployee, db: Db = pool) {
    const { id } = await insertRow<{ id: string }>(db, "employees", data, "id");
    return (await this.findById(id, db))!;
  },

  async update(id: string, data: Writable<Employee>, db: Db = pool) {
    await updateRow(db, "employees", id, data, "id");
    return (await this.findById(id, db))!;
  },

  async setServices(specialistId: string, serviceIds: string[], db: Db = pool) {
    await db.query(
      `DELETE FROM specialist_services WHERE specialist_id = $1 AND NOT (service_id = ANY($2::uuid[]))`,
      [specialistId, serviceIds],
    );
    if (serviceIds.length) {
      await db.query(
        `INSERT INTO specialist_services (specialist_id, service_id)
         SELECT $1, unnest($2::uuid[])
         ON CONFLICT (specialist_id, service_id) DO NOTHING`,
        [specialistId, serviceIds],
      );
    }
  },

  async providesService(specialistId: string, serviceId: string, db: Db = pool) {
    const { rows } = await db.query(
      `SELECT 1 FROM specialist_services WHERE specialist_id = $1 AND service_id = $2`,
      [specialistId, serviceId],
    );
    return rows.length > 0;
  },
};
