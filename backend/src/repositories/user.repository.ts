import { pool } from "../config/db.js";
import type { Db } from "../types/db.js";
import { cols, type MembershipRole, type Role, type User } from "../types/models.js";
import { updateRow } from "../utils/sql.js";

export interface UserWithAccess extends User {
  roles: { role: Role }[];
  memberships: { businessId: string; role: MembershipRole }[];
}

const SELECT_WITH_ACCESS = `
  SELECT ${cols.user("u")},
    COALESCE(
      (SELECT json_agg(json_build_object('role', r.role) ORDER BY r.created_at) FROM user_roles r WHERE r.user_id = u.id),
      '[]'
    ) AS roles,
    COALESCE(
      (SELECT json_agg(json_build_object('businessId', m.business_id, 'role', m.role) ORDER BY m.created_at)
       FROM business_memberships m WHERE m.user_id = u.id),
      '[]'
    ) AS memberships
  FROM users u`;

async function findOne(where: string, value: string, db: Db) {
  const { rows } = await db.query<UserWithAccess>(`${SELECT_WITH_ACCESS} WHERE ${where} = $1`, [value]);
  return rows[0] ?? null;
}

export const userRepository = {
  findById: (id: string, db: Db = pool) => findOne("u.id", id, db),

  findByEmail: (email: string, db: Db = pool) => findOne("u.email", email.toLowerCase(), db),

  async findCredentials(by: { email: string } | { id: string }, db: Db = pool) {
    const [column, value] = "email" in by ? ["email", by.email.toLowerCase()] : ["id", by.id];
    const { rows } = await db.query<{ id: string; passwordHash: string }>(
      `SELECT id, password_hash AS "passwordHash" FROM users WHERE ${column} = $1`,
      [value],
    );
    return rows[0] ?? null;
  },

  async create(
    data: { email: string; fullName: string; phone?: string | null; passwordHash: string; roles: Role[] },
    db: Db = pool,
  ) {
    const { rows } = await db.query<{ id: string }>(
      `WITH new_user AS (
         INSERT INTO users (email, full_name, phone, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING id
       ), new_roles AS (
         INSERT INTO user_roles (user_id, role)
         SELECT new_user.id, role FROM new_user, unnest($5::"Role"[]) AS role
       )
       SELECT id FROM new_user`,
      [data.email.toLowerCase(), data.fullName, data.phone ?? null, data.passwordHash, data.roles],
    );
    return (await findOne("u.id", rows[0]!.id, db))!;
  },

  async setPasswordHash(id: string, passwordHash: string, db: Db = pool) {
    await db.query(`UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1`, [id, passwordHash]);
  },

  async update(id: string, data: { fullName?: string; phone?: string | null; avatarUrl?: string | null }, db: Db = pool) {
    await updateRow(db, "users", id, data, "id");
    return (await findOne("u.id", id, db))!;
  },

  async grantRole(userId: string, role: Role, db: Db = pool) {
    await db.query(
      `INSERT INTO user_roles (user_id, role) VALUES ($1, $2)
       ON CONFLICT (user_id, role) DO NOTHING`,
      [userId, role],
    );
  },
};
