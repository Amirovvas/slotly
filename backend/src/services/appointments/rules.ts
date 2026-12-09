import type { AppointmentStatus, MembershipRole } from "../../generated/prisma/client.js";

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
  | { kind: "STAFF"; role: MembershipRole }
  | { kind: "ASSIGNED_SPECIALIST" };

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

export const requiresStarted = (to: AppointmentStatus) => to === "COMPLETED" || to === "NO_SHOW";

export function withinCustomerWindow(startAt: Date, windowHours: number, now: Date) {
  return now.getTime() <= customerChangeDeadline(startAt, windowHours).getTime();
}

export function customerChangeDeadline(startAt: Date, windowHours: number) {
  return new Date(startAt.getTime() - windowHours * 3_600_000);
}
