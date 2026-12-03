import { describe, expect, it } from "vitest";
import { actorMaySet, canTransition, withinCustomerWindow } from "../src/services/appointments/rules.js";
import { pointsFor } from "../src/services/loyalty.service.js";
import { reviewEligibility } from "../src/services/review.service.js";

describe("appointment state machine", () => {
  it("allows only documented transitions", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "COMPLETED")).toBe(true);
    expect(canTransition("CONFIRMED", "NO_SHOW")).toBe(true);
    expect(canTransition("PENDING", "COMPLETED")).toBe(false);
    expect(canTransition("COMPLETED", "CANCELLED")).toBe(false);
    expect(canTransition("CANCELLED", "CONFIRMED")).toBe(false);
  });

  it("customers may only cancel; specialists cannot do everything managers can", () => {
    expect(actorMaySet({ kind: "CUSTOMER" }, "CANCELLED")).toBe(true);
    expect(actorMaySet({ kind: "CUSTOMER" }, "CONFIRMED")).toBe(false);
    expect(actorMaySet({ kind: "CUSTOMER" }, "COMPLETED")).toBe(false);
    expect(actorMaySet({ kind: "ASSIGNED_SPECIALIST" }, "COMPLETED")).toBe(true);
    expect(actorMaySet({ kind: "STAFF", role: "OWNER" }, "NO_SHOW")).toBe(true);
    expect(actorMaySet({ kind: "STAFF", role: "SPECIALIST" }, "NO_SHOW")).toBe(false);
  });

  it("cancellation policy: customers only until the window", () => {
    const start = new Date("2026-12-03T10:00:00Z");
    expect(withinCustomerWindow(start, 24, new Date("2026-12-02T10:00:00Z"))).toBe(true);
    expect(withinCustomerWindow(start, 24, new Date("2026-12-02T10:00:01Z"))).toBe(false);
  });
});

describe("loyalty", () => {
  it("awards floor(amount × rate / 100)", () => {
    expect(pointsFor(3500, 5)).toBe(175);
    expect(pointsFor(99, 1)).toBe(0);
  });

});

describe("verified reviews", () => {
  const appt = { customerId: "u1", businessId: "b1", status: "COMPLETED" as const };

  it("allows a review of the user's own completed appointment", () => {
    expect(reviewEligibility("u1", appt, "b1", false)).toBeNull();
  });

  it("rejects incomplete, foreign, wrong-business and duplicate reviews", () => {
    expect(reviewEligibility("u1", { ...appt, status: "CONFIRMED" }, "b1", false)).toMatch(/completed/);
    expect(reviewEligibility("u2", appt, "b1", false)).toMatch(/own/);
    expect(reviewEligibility("u1", appt, "b2", false)).toMatch(/business/);
    expect(reviewEligibility("u1", appt, "b1", true)).toMatch(/already/);
    expect(reviewEligibility("u1", null, "b1", false)).toMatch(/own/);
  });
});

describe("temporary staff password", () => {
  it("is 12 unambiguous characters with at least one digit", async () => {
    const { generateTemporaryPassword } = await import("../src/services/staff-account.service.js");
    for (let i = 0; i < 200; i++) {
      const p = generateTemporaryPassword();
      expect(p).toMatch(/^[a-km-zA-HJ-NP-Z2-9]{12}$/);
      expect(p).toMatch(/\d/);
    }
  });

  it("forces a digit even when the random source picks only letters", async () => {
    const { generateTemporaryPassword } = await import("../src/services/staff-account.service.js");
    expect(generateTemporaryPassword(12, () => 0)).toMatch(/\d/);
  });
});

describe("customer change deadline", () => {
  it("is start minus the cancellation window and matches withinCustomerWindow", async () => {
    const { customerChangeDeadline, withinCustomerWindow } = await import("../src/services/appointments/rules.js");
    const start = new Date("2026-12-03T03:00:00Z"); // 09:00 in Bishkek
    expect(customerChangeDeadline(start, 24).toISOString()).toBe("2026-12-02T03:00:00.000Z");
    expect(withinCustomerWindow(start, 24, new Date("2026-12-02T03:00:00Z"))).toBe(true);
    expect(withinCustomerWindow(start, 24, new Date("2026-12-02T03:00:01Z"))).toBe(false);
  });
});

describe("current user cache", () => {
  const user = { id: "u1", supabaseUserId: "s1", email: "a@b.c", fullName: "A", roles: ["CUSTOMER" as const], memberships: [] };

  it("serves a cached user until the TTL, then expires", async () => {
    const cache = await import("../src/services/current-user-cache.js");
    cache.clearCurrentUserCache();
    cache.cacheCurrentUser(user, 1_000);
    expect(cache.getCachedCurrentUser("s1", 1_000 + 14_999)).toEqual(user);
    expect(cache.getCachedCurrentUser("s1", 1_000 + 15_000)).toBeUndefined();
  });

  it("is invalidated by our user id (after role/membership changes)", async () => {
    const cache = await import("../src/services/current-user-cache.js");
    cache.clearCurrentUserCache();
    cache.cacheCurrentUser(user);
    cache.invalidateCurrentUser("u1");
    expect(cache.getCachedCurrentUser("s1")).toBeUndefined();
  });
});
