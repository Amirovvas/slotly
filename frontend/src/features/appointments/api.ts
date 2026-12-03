"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http } from "@/lib/api/request";
import { qk } from "@/lib/query-keys";
import type { Appointment, AppointmentEvent, AppointmentStatus, Paginated } from "@/types/api-models";

export interface AppointmentsParams {
  scope?: "customer" | "business" | "specialist";
  businessId?: string;
  specialistId?: string;
  status?: string; // comma-separated
  from?: string;
  to?: string;
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export const useAppointments = (params: AppointmentsParams, enabled = true) =>
  useQuery({
    queryKey: qk.appointments(params),
    queryFn: () => http.get<Paginated<Appointment>>("/appointments", { limit: 50, ...params }),
    enabled,
    placeholderData: keepPreviousData,
  });

export const useAppointmentHistory = (id: string | undefined) =>
  useQuery({ queryKey: ["appointment-history", id], queryFn: () => http.get<AppointmentEvent[]>(`/appointments/${id}/history`), enabled: !!id });

export interface CreateAppointmentInput {
  branchId: string;
  serviceId: string;
  specialistId: string;
  startAt: string;
  notes?: string;
  customerId?: string;
}

export function useAppointmentMutations() {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["appointments"] }),
      qc.invalidateQueries({ queryKey: ["availability"] }),
      qc.invalidateQueries({ queryKey: ["notifications"] }),
    ]);

  return {
    create: useMutation({ mutationFn: (body: CreateAppointmentInput) => http.post<Appointment>("/appointments", body), onSuccess: refresh }),
    updateStatus: useMutation({
      mutationFn: ({ id, status }: { id: string; status: Extract<AppointmentStatus, "CONFIRMED" | "COMPLETED" | "NO_SHOW"> }) =>
        http.patch<Appointment>(`/appointments/${id}`, { status }),
      onSuccess: () => Promise.all([refresh(), qc.invalidateQueries({ queryKey: ["loyalty"] })]),
    }),
    cancel: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason?: string }) => http.post<Appointment>(`/appointments/${id}/cancel`, { reason }),
      onSuccess: refresh,
    }),
    reschedule: useMutation({
      mutationFn: ({ id, startAt, specialistId }: { id: string; startAt: string; specialistId?: string }) =>
        http.post<Appointment>(`/appointments/${id}/reschedule`, { startAt, specialistId }),
      onSuccess: refresh,
    }),
  };
}
