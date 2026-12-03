import type { BadgeTone } from "@/components/ui";
import type { AppointmentStatus } from "@/types/api-models";

export const appointmentStatusMeta: Record<AppointmentStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Ожидает", tone: "warning" },
  CONFIRMED: { label: "Подтверждена", tone: "info" },
  COMPLETED: { label: "Завершена", tone: "success" },
  CANCELLED: { label: "Отменена", tone: "neutral" },
  NO_SHOW: { label: "Неявка", tone: "danger" },
};

/** Upcoming = still active (the backend only allows changes to these). */
export const isActiveStatus = (status: AppointmentStatus) => status === "PENDING" || status === "CONFIRMED";
