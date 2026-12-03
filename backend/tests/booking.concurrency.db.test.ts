import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Real-database integration test: N concurrent bookings of the SAME slot must
 * produce exactly one appointment. Runs only with RUN_DB_TESTS=true and a real
 * DATABASE_URL (e.g. `RUN_DB_TESTS=true npm test` with backend/.env loaded).
 * All fixtures are removed afterwards.
 */
const enabled = process.env.RUN_DB_TESTS === "true";

describe.skipIf(!enabled)("booking concurrency (real DB)", async () => {
  const { prisma } = await import("../src/config/prisma.js");
  const { appointmentService } = await import("../src/services/appointments/appointment.service.js");
  const { addDays, todayIn, zonedToUtc } = await import("../src/utils/time.js");
  type CurrentUser = import("../src/types/auth.js").CurrentUser;

  const tag = randomUUID().slice(0, 8);
  const ids: Record<string, string> = {};
  const customers: CurrentUser[] = [];

  beforeAll(async () => {
    const owner = await prisma.user.create({ data: { supabaseUserId: randomUUID(), email: `owner-${tag}@test.invalid`, fullName: "Owner" } });
    const business = await prisma.business.create({ data: { name: `T ${tag}`, slug: `t-${tag}`, ownerId: owner.id, minLeadMinutes: 0 } });
    const branch = await prisma.branch.create({ data: { businessId: business.id, name: "T", address: "T", city: "T", timezone: "Europe/Moscow" } });
    const service = await prisma.service.create({ data: { businessId: business.id, name: "Cut", durationMinutes: 60, price: 1000 } });
    const employee = await prisma.employee.create({ data: { userId: owner.id, businessId: business.id, branchId: branch.id, position: "T" } });
    await prisma.specialistService.create({ data: { specialistId: employee.id, serviceId: service.id } });
    await prisma.workingHours.createMany({
      data: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ branchId: branch.id, specialistId: null, dayOfWeek: d, startMinute: 0, endMinute: 1440 })),
    });
    Object.assign(ids, { owner: owner.id, business: business.id, branch: branch.id, service: service.id, employee: employee.id });

    for (let i = 0; i < 5; i++) {
      const u = await prisma.user.create({ data: { supabaseUserId: randomUUID(), email: `c${i}-${tag}@test.invalid`, fullName: `C${i}` } });
      customers.push({ id: u.id, supabaseUserId: u.supabaseUserId, email: u.email, fullName: u.fullName, roles: ["CUSTOMER"], memberships: [] });
    }
  });

  afterAll(async () => {
    const where = { businessId: ids.business };
    await prisma.notification.deleteMany({ where: { userId: { in: [ids.owner!, ...customers.map((c) => c.id)] } } });
    await prisma.appointmentEvent.deleteMany({ where: { appointment: where } });
    await prisma.appointment.deleteMany({ where });
    await prisma.business.deleteMany({ where: { id: ids.business } }); // cascades branch, service, employee…
    await prisma.employee.deleteMany({ where: { userId: ids.owner } });
    await prisma.user.deleteMany({ where: { id: { in: [ids.owner!, ...customers.map((c) => c.id)] } } });
    await prisma.$disconnect();
  });

  it("only one of 5 simultaneous bookings for the same slot succeeds", async () => {
    const day = addDays(todayIn("Europe/Moscow"), 2);
    const startAt = zonedToUtc(day, 12 * 60, "Europe/Moscow");

    const results = await Promise.allSettled(
      customers.map((c) =>
        appointmentService.create(c, { branchId: ids.branch!, serviceId: ids.service!, specialistId: ids.employee!, startAt }),
      ),
    );

    const ok = results.filter((r) => r.status === "fulfilled");
    const conflicts = results.filter((r) => r.status === "rejected" && (r.reason as { statusCode?: number }).statusCode === 409);
    expect(ok).toHaveLength(1);
    expect(conflicts).toHaveLength(4);
    expect(await prisma.appointment.count({ where: { businessId: ids.business, status: { in: ["PENDING", "CONFIRMED"] } } })).toBe(1);
  });

  it("an overlapping slot is rejected", async () => {
    const day = addDays(todayIn("Europe/Moscow"), 2);
    await expect(
      appointmentService.create(customers[1]!, {
        branchId: ids.branch!,
        serviceId: ids.service!,
        specialistId: ids.employee!,
        startAt: zonedToUtc(day, 12 * 60 + 30, "Europe/Moscow"),
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});
