import { pool } from "../config/db.js";
import type { Db } from "../types/db.js";
import {
  cols,
  type Branch,
  type Business,
  type BusinessCategory,
  type BusinessStatus,
  type LoyaltyProgram,
  type MembershipRole,
} from "../types/models.js";
import { insertRow, likePattern, updateRow } from "../utils/sql.js";

export interface BusinessListFilter {
  q?: string;
  categorySlug?: string;
  city?: string;
  sort: "rating" | "newest" | "name";
  skip: number;
  take: number;
}

interface BusinessListRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  averageRating: string;
  reviewsCount: number;
  currency: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
}

export interface NewBusiness {
  name: string;
  slug: string;
  description?: string | null;
  categoryId?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  currency?: string;
  ownerId: string;
}

export type BusinessChanges = Partial<Omit<Business, "id" | "ownerId" | "createdAt" | "updatedAt" | "averageRating" | "reviewsCount">> & {
  status?: BusinessStatus;
};

const ORDER_BY = {
  rating: "b.average_rating DESC, b.reviews_count DESC, b.id",
  newest: "b.created_at DESC, b.id",
  name: "b.name ASC, b.id",
} as const;

export const businessRepository = {
  async list(filter: BusinessListFilter, db: Db = pool) {
    const params: unknown[] = [];
    const conditions = ["b.status = 'ACTIVE'"];
    if (filter.categorySlug) {
      params.push(filter.categorySlug);
      conditions.push(`c.slug = $${params.length}`);
    }
    if (filter.city) {
      params.push(filter.city);
      conditions.push(`EXISTS (
        SELECT 1 FROM branches br
        WHERE br.business_id = b.id AND br.status = 'ACTIVE' AND lower(br.city) = lower($${params.length})
      )`);
    }
    if (filter.q) {
      params.push(likePattern(filter.q));
      conditions.push(`(
        b.name ILIKE $${params.length}
        OR EXISTS (SELECT 1 FROM services s WHERE s.business_id = b.id AND s.is_active AND s.name ILIKE $${params.length})
      )`);
    }
    const from = `FROM businesses b LEFT JOIN business_categories c ON c.id = b.category_id WHERE ${conditions.join(" AND ")}`;

    const [page, count] = await Promise.all([
      db.query<BusinessListRow>(
        `SELECT b.id, b.name, b.slug, b.description, b.logo_url AS "logoUrl", b.cover_url AS "coverUrl",
                b.average_rating AS "averageRating", b.reviews_count AS "reviewsCount", b.currency,
                c.id AS "categoryId", c.name AS "categoryName", c.slug AS "categorySlug"
         ${from}
         ORDER BY ${ORDER_BY[filter.sort]}
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, filter.take, filter.skip],
      ),
      db.query<{ total: number }>(`SELECT count(*)::int AS total ${from}`, params),
    ]);

    const ids = page.rows.map((row) => row.id);
    const [branches, cheapest] = ids.length
      ? await Promise.all([
          db.query<Pick<Branch, "id" | "businessId" | "name" | "address" | "city" | "latitude" | "longitude" | "timezone">>(
            `SELECT id, business_id AS "businessId", name, address, city, latitude, longitude, timezone
             FROM branches
             WHERE business_id = ANY($1::uuid[]) AND status = 'ACTIVE'
             ORDER BY created_at`,
            [ids],
          ),
          db.query<{ id: string; businessId: string; name: string; price: string; durationMinutes: number }>(
            `SELECT DISTINCT ON (business_id)
                    id, business_id AS "businessId", name, price, duration_minutes AS "durationMinutes"
             FROM services
             WHERE business_id = ANY($1::uuid[]) AND is_active
             ORDER BY business_id, price ASC`,
            [ids],
          ),
        ])
      : [{ rows: [] }, { rows: [] }];

    const items = page.rows.map(({ categoryId, categoryName, categorySlug, ...business }) => ({
      ...business,
      category: categoryId ? { id: categoryId, name: categoryName!, slug: categorySlug! } : null,
      branches: branches.rows.filter((br) => br.businessId === business.id).map(({ businessId: _, ...br }) => br),
      services: cheapest.rows.filter((s) => s.businessId === business.id).map(({ businessId: _, ...s }) => s),
    }));
    return { items, total: count.rows[0]!.total };
  },

  async findByIdOrSlug(idOrSlug: string, db: Db = pool) {
    const { rows } = await db.query<Business>(
      `SELECT ${cols.business()} FROM businesses WHERE ${isUuid(idOrSlug) ? "id" : "slug"} = $1`,
      [idOrSlug],
    );
    const business = rows[0];
    if (!business) return null;

    const [category, branches, loyalty] = await Promise.all([
      business.categoryId
        ? db.query<Pick<BusinessCategory, "id" | "name" | "slug">>(`SELECT id, name, slug FROM business_categories WHERE id = $1`, [business.categoryId])
        : { rows: [] },
      db.query<Branch>(`SELECT ${cols.branch()} FROM branches WHERE business_id = $1 AND status = 'ACTIVE' ORDER BY created_at`, [business.id]),
      db.query<LoyaltyProgram>(`SELECT ${cols.loyaltyProgram()} FROM loyalty_programs WHERE business_id = $1`, [business.id]),
    ]);
    return { ...business, category: category.rows[0] ?? null, branches: branches.rows, loyaltyProgram: loyalty.rows[0] ?? null };
  },

  async findById(id: string, db: Db = pool) {
    const { rows } = await db.query<Business>(`SELECT ${cols.business()} FROM businesses WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  async namesByIds(ids: string[], db: Db = pool) {
    if (!ids.length) return [];
    const { rows } = await db.query<{ id: string; name: string; slug: string }>(
      `SELECT id, name, slug FROM businesses WHERE id = ANY($1::uuid[])`,
      [ids],
    );
    return rows;
  },

  async clients(businessId: string, q: string | undefined, opts: { skip: number; take: number }, db: Db = pool) {
    const params: unknown[] = [businessId];
    let search = "";
    if (q) {
      params.push(likePattern(q));
      search = `AND (u.full_name ILIKE $2 OR u.email ILIKE $2 OR u.phone ILIKE $2)`;
    }
    const [page, count] = await Promise.all([
      db.query<{
        id: string;
        fullName: string;
        email: string;
        phone: string | null;
        avatarUrl: string | null;
        visits: number;
        bookings: number;
        lastVisitAt: Date | null;
      }>(
        `SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.avatar_url AS "avatarUrl",
                count(*) FILTER (WHERE a.status = 'COMPLETED')::int AS visits,
                count(*)::int AS bookings,
                max(a.start_at) AS "lastVisitAt"
         FROM users u
         JOIN appointments a ON a.customer_id = u.id AND a.business_id = $1
         WHERE true ${search}
         GROUP BY u.id
         ORDER BY u.full_name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, opts.take, opts.skip],
      ),
      db.query<{ total: number }>(
        `SELECT count(DISTINCT u.id)::int AS total
         FROM users u
         JOIN appointments a ON a.customer_id = u.id AND a.business_id = $1
         WHERE true ${search}`,
        params,
      ),
    ]);
    return { items: page.rows, total: count.rows[0]!.total };
  },

  async slugExists(slug: string, db: Db = pool) {
    const { rows } = await db.query(`SELECT 1 FROM businesses WHERE slug = $1`, [slug]);
    return rows.length > 0;
  },

  create: (data: NewBusiness, db: Db = pool) => insertRow<Business>(db, "businesses", data, cols.business()),

  update: async (id: string, data: BusinessChanges, db: Db = pool) => (await updateRow<Business>(db, "businesses", id, data, cols.business()))!,

  async addMembership(data: { userId: string; businessId: string; role: MembershipRole }, db: Db = pool) {
    await db.query(
      `INSERT INTO business_memberships (user_id, business_id, role) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, business_id) DO NOTHING`,
      [data.userId, data.businessId, data.role],
    );
  },

  async managers(businessId: string, db: Db = pool) {
    const { rows } = await db.query<{ userId: string }>(
      `SELECT user_id AS "userId" FROM business_memberships WHERE business_id = $1 AND role IN ('OWNER', 'MANAGER')`,
      [businessId],
    );
    return rows;
  },

  async listCategories(db: Db = pool) {
    const { rows } = await db.query<BusinessCategory>(`SELECT ${cols.category()} FROM business_categories ORDER BY name`);
    return rows;
  },

  async listCities(db: Db = pool) {
    const { rows } = await db.query<{ city: string }>(
      `SELECT DISTINCT br.city
       FROM branches br
       JOIN businesses b ON b.id = br.business_id
       WHERE br.status = 'ACTIVE' AND b.status = 'ACTIVE'
       ORDER BY br.city`,
    );
    return rows;
  },

  async findCategoryById(id: string, db: Db = pool) {
    const { rows } = await db.query<BusinessCategory>(`SELECT ${cols.category()} FROM business_categories WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  async refreshRating(businessId: string, db: Db = pool) {
    const { rows } = await db.query<Business>(
      `UPDATE businesses b
       SET average_rating = COALESCE(stats.avg_rating, 0),
           reviews_count = stats.total,
           updated_at = now()
       FROM (
         SELECT round(avg(rating), 1) AS avg_rating, count(*)::int AS total
         FROM reviews WHERE business_id = $1
       ) AS stats
       WHERE b.id = $1
       RETURNING ${cols.business("b")}`,
      [businessId],
    );
    return rows[0]!;
  },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID_RE.test(value);
