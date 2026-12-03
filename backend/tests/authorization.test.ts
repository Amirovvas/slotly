import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Authorization tests. Supabase token verification and the user/business
 * repositories are mocked, so no network or database is needed.
 */

const tokens: Record<string, string> = {
  "customer-token": "00000000-0000-4000-8000-000000000001",
  "specialist-token": "00000000-0000-4000-8000-000000000002",
  "owner-token": "00000000-0000-4000-8000-000000000003",
};

const BUSINESS_A = "10000000-0000-4000-8000-00000000000a";
const BUSINESS_B = "10000000-0000-4000-8000-00000000000b";

const users = {
  [tokens["customer-token"]!]: { roles: ["CUSTOMER"], memberships: [] },
  [tokens["specialist-token"]!]: { roles: ["CUSTOMER", "SPECIALIST"], memberships: [{ businessId: BUSINESS_B, role: "SPECIALIST" }] },
  [tokens["owner-token"]!]: { roles: ["CUSTOMER", "BUSINESS_OWNER"], memberships: [{ businessId: BUSINESS_A, role: "OWNER" }] },
} as const;

vi.mock("../src/config/supabase.js", () => ({
  supabase: {
    auth: {
      getClaims: vi.fn(async (token: string) => {
        const sub = tokens[token];
        return sub ? { data: { claims: { sub, email: `${sub}@test.dev` } }, error: null } : { data: null, error: new Error("invalid") };
      }),
    },
  },
  supabaseAdmin: null,
}));

vi.mock("../src/repositories/user.repository.js", () => ({
  userRepository: {
    findBySupabaseId: vi.fn(async (sid: string) => {
      const u = users[sid as keyof typeof users];
      if (!u) return null;
      return {
        id: `user-${sid}`,
        supabaseUserId: sid,
        email: `${sid}@test.dev`,
        fullName: "Test",
        phone: null,
        avatarUrl: null,
        createdAt: new Date(),
        roles: u.roles.map((role) => ({ role })),
        memberships: u.memberships,
      };
    }),
  },
}));

vi.mock("../src/repositories/business.repository.js", () => ({
  isUuid: () => true,
  businessRepository: {
    findById: vi.fn(async (id: string) => ({ id, status: "ACTIVE" })),
    findCategoryById: vi.fn(async () => null),
    update: vi.fn(async (id: string, data: object) => ({ id, ...data })),
  },
}));

const { createApp } = await import("../src/app.js");
const app = createApp();

const as = (token: string) => ({ Authorization: `Bearer ${token}` });

describe("authentication", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects protected routes without a token", async () => {
    for (const [method, path] of [
      ["get", "/api/v1/auth/me"],
      ["get", "/api/v1/appointments"],
      ["post", "/api/v1/appointments"],
      ["get", "/api/v1/notifications"],
      ["patch", `/api/v1/businesses/${BUSINESS_A}`],
    ] as const) {
      const res = await request(app)[method](path);
      expect(res.status, `${method.toUpperCase()} ${path}`).toBe(401);
      expect(res.body.success).toBe(false);
    }
  });

  it("rejects an invalid token", async () => {
    const res = await request(app).get("/api/v1/auth/me").set(as("forged"));
    expect(res.status).toBe(401);
  });
});

describe("role & ownership checks", () => {
  it("customer cannot perform owner-only operations", async () => {
    const res = await request(app).patch(`/api/v1/businesses/${BUSINESS_A}`).set(as("customer-token")).send({ name: "Hacked" });
    expect(res.status).toBe(403);
  });

  it("customer cannot configure a loyalty program (global role gate)", async () => {
    const res = await request(app)
      .put(`/api/v1/businesses/${BUSINESS_A}/loyalty-program`)
      .set(as("customer-token"))
      .send({ name: "x", pointsPerUnit: 5, isActive: true });
    expect(res.status).toBe(403);
  });

  it("owner can update their own business", async () => {
    const res = await request(app).patch(`/api/v1/businesses/${BUSINESS_A}`).set(as("owner-token")).send({ name: "Maison Studio" });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Maison Studio");
  });

  it("owner cannot touch a business they do not own", async () => {
    const res = await request(app).patch(`/api/v1/businesses/${BUSINESS_B}`).set(as("owner-token")).send({ name: "Nope" });
    expect(res.status).toBe(403);
  });

  it("specialist cannot read another business's appointments", async () => {
    const res = await request(app).get(`/api/v1/appointments?scope=business&businessId=${BUSINESS_A}`).set(as("specialist-token"));
    expect(res.status).toBe(403);
  });

  it("specialist cannot read business-wide data of their own business (managers only)", async () => {
    const res = await request(app).get(`/api/v1/appointments?scope=business&businessId=${BUSINESS_B}`).set(as("specialist-token"));
    expect(res.status).toBe(403);
  });

  it("role/ownership fields in the body are ignored by validation (no mass assignment)", async () => {
    const res = await request(app)
      .patch(`/api/v1/businesses/${BUSINESS_A}`)
      .set(as("owner-token"))
      .send({ name: "Ok", ownerId: "someone-else", averageRating: 5 });
    expect(res.status).toBe(200);
    expect(res.body.data.ownerId).toBeUndefined();
    expect(res.body.data.averageRating).toBeUndefined();
  });
});

describe("validation", () => {
  it("returns 400 with field errors for invalid input", async () => {
    const res = await request(app).get("/api/v1/availability?branchId=not-a-uuid&date=tomorrow");
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
    expect(res.body.errors.length).toBeGreaterThan(0);
  });
});
