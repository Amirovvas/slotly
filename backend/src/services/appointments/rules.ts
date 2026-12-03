import type { AppointmentStatus, MembershipRole } from "../../generated/prisma/client.js";

/**
 * Appointment state machine (pure, unit-tested).
 *
 *   PENDING ──▶ CONFIRMED ──▶ COMPLETED
 *      │            │  └────▶ NO_SHOW
 *      └────────────┴───────▶ CANCELLED
 */
export const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export const canTransition = (from: AppointmentStatus, to: AppointmentStatus) => TRANSITIONS[from].includes(to);

export type Actor =
  | { kind: "CUSTOMER" }
  | { kind: "STAFF"; role: MembershipRole } // OWNER / MANAGER of the business
  | { kind: "ASSIGNED_SPECIALIST" };

/** Which target statuses each actor may set (on top of the state machine). */
export function actorMaySet(actor: Actor, to: AppointmentStatus): boolean {
  switch (actor.kind) {
    case "CUSTOMER":
      return to === "CANCELLED";
    case "STAFF":
      return actor.role === "OWNER" || actor.role === "MANAGER";
    case "ASSIGNED_SPECIALIST":
      return to === "CONFIRMED" || to === "COMPLETED" || to === "NO_SHOW" || to === "CANCELLED";
  }
}

/** COMPLETED / NO_SHOW only make sense once the visit has started. */
export const requiresStarted = (to: AppointmentStatus) => to === "COMPLETED" || to === "NO_SHOW";

/**
 * Customer self-service cancellation/reschedule is allowed until
 * `cancellationWindowHours` before the start. Staff are not limited.
 */
export function withinCustomerWindow(startAt: Date, windowHours: number, now: Date) {
  return now.getTime() <= customerChangeDeadline(startAt, windowHours).getTime();
}

/** Last moment a customer may cancel or reschedule on their own (start − window). Pure. */
export function customerChangeDeadline(startAt: Date, windowHours: number) {
  return new Date(startAt.getTime() - windowHours * 3_600_000);
}
