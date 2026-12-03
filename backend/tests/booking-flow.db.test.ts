import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * End-to-end business flow on the REAL database through the service layer
 * (same code paths as the HTTP API, without Supabase Auth accounts):
 * owner creates studio → service → specialist → hours → customer books →
 * policy/permissions → complete → loyalty → verified review → cancel.
 * Runs only with RUN_DB_TESTS=true. All data is removed afterwards.
 */
const enabled = process.env.RUN_DB_TESTS === "true";

describe.skipIf(!enabled)("booking flow (real DB)", async () => {
  const { prisma } = await import("../src/config/prisma.js");
  const { businessService } = await import("../src/services/business.service.js");
  const { catalogService, specialistService } = await import("../src/services/catalog.service.js");
  const { scheduleService } = await import("../src/services/schedule.service.js");
  const { availabilityService } = await import("../src/services/availability/availability.service.js");
  const { appointmentService } = await import("../src/services/appointments/appointment.service.js");
  const { loyaltyService } = await import("../src/services/loyalty.service.js");
  const { reviewService } = await import("../src/services/review.service.js");
  const { userService } = await import("../src/services/user.service.js");
  const { staffAccountService } = await import("../src/services/staff-account.service.js");
  const { addDays, todayIn, zonedToUtc } = await import("../src/utils/time.js");
  type CurrentUser = import("../src/types/auth.js").CurrentUser;

  const tag = randomUUID().slice(0, 8);
  const TZ = "Europe/Moscow";
  const userIds: string[] = [];
  let businessId = "";
  let branchId = "";
  let serviceId = "";
  let specialistId = "";
  let owner: CurrentUser;
  let master: CurrentUser;
  let customer: CurrentUser;
  let stranger: CurrentUser;

  // Simulates GET /auth/me after sign-in: profile sync → roles from DB.
  const signIn = async (name: string) => {
    const u = await userService.syncFromIdentity({ supabaseUserId: randomUUID(), email: `${name}-${tag}@test.invalid`, fullName: name });
    userIds.push(u.id);
    return u;
  };
  const refresh = (u: CurrentUser) => userService.syncFromIdentity({ supabaseUserId: u.supabaseUserId, email: u.email });

  beforeAll(async () => {
    owner = await signIn("Owner");
    master = await signIn("Master");
    customer = await signIn("Customer");
    stranger = await signIn("Stranger");
  });

  afterAll(async () => {
    if (businessId) {
      const where = { businessId };
      await prisma.review.deleteMany({ where });
      await prisma.loyaltyTransaction.deleteMany({ where });
      await prisma.appointmentEvent.deleteMany({ where: { appointment: where } });
      await prisma.appointment.deleteMany({ where });
      await prisma.employee.deleteMany({ where });
      await prisma.business.deleteMany({ where: { id: businessId } });
    }
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  it("new users start as CUSTOMER only", () => {
    expect(owner.roles).toEqual(["CUSTOMER"]);
    expect(owner.memberships).toEqual([]);
  });

  it("owner creates a studio with a branch → gets BUSINESS_OWNER + OWNER membership", async () => {
    const business = await businessService.create(owner, {
      name: `Тест Студия ${tag}`,
      currency: "RUB",
      branch: { name: "Центр", address: "ул. Тестовая, 1", city: "Москва", timezone: TZ },
    });
    businessId = business.id;
    owner = await refresh(owner);
    expect(owner.roles).toContain("BUSINESS_OWNER");
    expect(owner.memberships).toEqual([{ businessId, role: "OWNER" }]);
    expect(business.slug).toMatch(/^test-studiya/);

    const branches = await prisma.branch.findMany({ where: { businessId } });
    branchId = branches[0]!.id;
  });

  it("owner configures service, hours, rules and loyalty; strangers are rejected", async () => {
    const service = await catalogService.create(owner, businessId, { name: "Стрижка", durationMinutes: 60, price: 2000, isActive: true });
    serviceId = service.id;
    await scheduleService.setBranchHours(owner, branchId, {
      days: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ dayOfWeek: d, isWorking: true, start: 9 * 60, end: 21 * 60 })),
    });
    await businessService.update(owner, businessId, { minLeadMinutes: 0, cancellationWindowHours: 24 });
    await loyaltyService.upsertProgram(owner, businessId, { name: "Бонусы", pointsPerUnit: 5, isActive: true });

    await expect(catalogService.create(stranger, businessId, { name: "x", durationMinutes: 30, price: 1, isActive: true })).rejects.toMatchObject({ statusCode: 403 });
    await expect(businessService.update(customer, businessId, { name: "hack" })).rejects.toMatchObject({ statusCode: 403 });
  });

  it("owner adds a specialist by email → SPECIALIST role + membership", async () => {
    const { specialist: sp, temporaryPassword } = await specialistService.create(owner, businessId, {
      email: master.email,
      branchId,
      position: "Барбер",
      serviceIds: [serviceId],
      role: "SPECIALIST",
    });
    specialistId = sp.id;
    expect(temporaryPassword).toBeNull(); // existing account is linked, no new password
    master = await refresh(master);
    expect(master.roles).toContain("SPECIALIST");
    expect(sp.serviceIds).toEqual([serviceId]);
  });

  it("a specialist without an account needs a name; then gets an account with a temporary password", async () => {
    const email = `new-master-${tag}@test.invalid`;
    const base = { email, branchId, position: "Стилист", serviceIds: [serviceId], role: "SPECIALIST" as const };
    await expect(specialistService.create(owner, businessId, base)).rejects.toMatchObject({ statusCode: 400 });
    await expect(specialistService.create(stranger, businessId, { ...base, fullName: "Чужой" })).rejects.toMatchObject({ statusCode: 403 });

    const { specialist, temporaryPassword } = await specialistService.create(owner, businessId, { ...base, fullName: "Новый Мастер" });
    try {
      expect(specialist.fullName).toBe("Новый Мастер");
      expect(temporaryPassword).toMatch(/^(?=.*\d)[A-Za-z0-9]{12}$/);
      const created = await prisma.user.findUnique({ where: { email }, include: { roles: true } });
      expect(created?.roles.map((r) => r.role)).toEqual(expect.arrayContaining(["CUSTOMER", "SPECIALIST"]));
    } finally {
      // Clean up the real Supabase Auth user and the profile it got.
      const created = await prisma.user.findUnique({ where: { email } });
      await prisma.employee.deleteMany({ where: { id: specialist.id } });
      if (created) {
        await prisma.businessMembership.deleteMany({ where: { userId: created.id } });
        await prisma.userRole.deleteMany({ where: { userId: created.id } });
        await prisma.user.delete({ where: { id: created.id } });
        await staffAccountService.remove(created.supabaseUserId);
      }
    }
  });

  it("availability is computed by the server; customer books; double booking is rejected", async () => {
    const day = addDays(todayIn(TZ), 3);
    const availability = await availabilityService.forDay({ branchId, serviceId, date: day });
    const slots = availability.specialists[0]!.slots;
    expect(slots[0]!.time).toBe("09:00");
    expect(slots.at(-1)!.time).toBe("20:00");

    const startAt = zonedToUtc(day, 10 * 60, TZ);
    const appt = await appointmentService.create(customer, { branchId, serviceId, specialistId, startAt });
    expect(appt.status).toBe("CONFIRMED"); // autoConfirm default
    expect(Number(appt.priceAtBooking)).toBe(2000); // price from DB

    await expect(appointmentService.create(stranger, { branchId, serviceId, specialistId, startAt })).rejects.toMatchObject({ statusCode: 409 });

    const after = await availabilityService.forDay({ branchId, serviceId, date: day });
    expect(after.specialists[0]!.slots.map((s) => s.time)).not.toContain("10:00");
  });

  it("customers see only their own appointments; specialist sees assigned ones", async () => {
    const mine = await appointmentService.list(customer, { scope: "customer", page: 1, limit: 20, order: "asc" });
    expect(mine.items).toHaveLength(1);
    const theirs = await appointmentService.list(stranger, { scope: "customer", page: 1, limit: 20, order: "asc" });
    expect(theirs.items).toHaveLength(0);
    const assigned = await appointmentService.list(master, { scope: "specialist", page: 1, limit: 20, order: "asc" });
    expect(assigned.items).toHaveLength(1);
    await expect(appointmentService.getById(stranger, mine.items[0]!.id)).rejects.toMatchObject({ statusCode: 404 });
  });

  it("reschedule validates availability and keeps history", async () => {
    const [appt] = (await appointmentService.list(customer, { scope: "customer", page: 1, limit: 20, order: "asc" })).items;
    const day = addDays(todayIn(TZ), 3);
    const moved = await appointmentService.reschedule(customer, appt!.id, { startAt: zonedToUtc(day, 12 * 60, TZ) });
    expect(moved.local.minute).toBe(12 * 60);
    const history = await appointmentService.history(customer, appt!.id);
    expect(history.map((e) => e.type)).toEqual(["CREATED", "RESCHEDULED"]);
  });

  it("visit completed → loyalty awarded once → verified review allowed once", async () => {
    // A past visit: insert directly (booking API refuses past slots by design).
    const past = await prisma.appointment.create({
      data: {
        customerId: customer.id, businessId, branchId, specialistId, serviceId,
        startAt: new Date(Date.now() - 3 * 3600_000), endAt: new Date(Date.now() - 2 * 3600_000),
        status: "CONFIRMED", priceAtBooking: 2000, currency: "RUB",
      },
    });

    await expect(reviewService.create(customer, { appointmentId: past.id, businessId, rating: 5 })).rejects.toMatchObject({ statusCode: 403 });
    await expect(appointmentService.update(customer, past.id, { status: "COMPLETED" })).rejects.toMatchObject({ statusCode: 403 });

    await appointmentService.update(master, past.id, { status: "COMPLETED" });
    const balances = await loyaltyService.balances(customer);
    expect(balances).toEqual([{ businessId, businessName: expect.any(String), points: 100 }]); // 2000 × 5 / 100

    await expect(appointmentService.update(master, past.id, { status: "NO_SHOW" })).rejects.toMatchObject({ statusCode: 409 });
    expect((await loyaltyService.balances(customer))[0]!.points).toBe(100); // still awarded once

    await reviewService.create(customer, { appointmentId: past.id, businessId, rating: 5, comment: "Отлично" });
    await expect(reviewService.create(customer, { appointmentId: past.id, businessId, rating: 4 })).rejects.toMatchObject({ statusCode: 409 });
    await expect(reviewService.create(stranger, { appointmentId: past.id, businessId, rating: 1 })).rejects.toMatchObject({ statusCode: 403 });

    const business = await businessService.requireExisting(businessId);
    expect(Number(business.averageRating)).toBe(5);
    expect(business.reviewsCount).toBe(1);
  });

  it("customer cancels an upcoming visit once", async () => {
    const [appt] = (await appointmentService.list(customer, { scope: "customer", status: ["CONFIRMED"], page: 1, limit: 20, order: "asc" })).items.filter(
      (a) => new Date(a.startAt) > new Date(),
    );
    const cancelled = await appointmentService.cancel(customer, appt!.id, "Изменились планы");
    expect(cancelled.status).toBe("CANCELLED");

    await expect(appointmentService.cancel(customer, appt!.id, undefined)).rejects.toMatchObject({ statusCode: 409 });
  });
});
