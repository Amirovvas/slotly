"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http } from "@/lib/api/request";
import { qk } from "@/lib/query-keys";
import type {
  Availability,
  Branch,
  BusinessDetail,
  BusinessListItem,
  Category,
  Client,
  LoyaltyProgram,
  Paginated,
  Review,
  ScheduleException,
  Service,
  Specialist,
  WeekDayHours,
} from "@/types/api-models";

export interface BusinessesParams {
  q?: string;
  category?: string;
  city?: string;
  sort?: "rating" | "newest" | "name";
  page?: number;
  limit?: number;
}

// ── Queries ───────────────────────────────────────────────────────────
export const useCategories = () =>
  useQuery({ queryKey: qk.categories, queryFn: () => http.get<Category[]>("/categories"), staleTime: 60 * 60_000 });

export const useCities = () => useQuery({ queryKey: qk.cities, queryFn: () => http.get<string[]>("/cities"), staleTime: 60 * 60_000 });

export const useBusinesses = (params: BusinessesParams) =>
  useQuery({
    queryKey: qk.businesses(params),
    queryFn: () => http.get<Paginated<BusinessListItem>>("/businesses", { ...params }),
    placeholderData: keepPreviousData,
  });

// Studio data changes rarely and every edit invalidates it, so keep it fresh for a while:
// navigating between catalog, profile and booking does not refetch it each time.
const CATALOG_STALE = 5 * 60_000;

export const useBusiness = (idOrSlug: string | undefined) =>
  useQuery({ queryKey: qk.business(idOrSlug ?? ""), queryFn: () => http.get<BusinessDetail>(`/businesses/${idOrSlug}`), enabled: !!idOrSlug, staleTime: CATALOG_STALE });

export const useBranches = (businessId: string | undefined) =>
  useQuery({ queryKey: qk.branches(businessId ?? ""), queryFn: () => http.get<Branch[]>(`/businesses/${businessId}/branches`), enabled: !!businessId, staleTime: CATALOG_STALE });

export const useServices = (businessId: string | undefined) =>
  useQuery({ queryKey: qk.services(businessId ?? ""), queryFn: () => http.get<Service[]>(`/businesses/${businessId}/services`), enabled: !!businessId, staleTime: CATALOG_STALE });

export const useSpecialists = (businessId: string | undefined, params: { branchId?: string; serviceId?: string } = {}) =>
  useQuery({
    queryKey: qk.specialists(businessId ?? "", params),
    queryFn: () => http.get<Specialist[]>(`/businesses/${businessId}/specialists`, params),
    enabled: !!businessId,
    staleTime: CATALOG_STALE,
  });

export const useSpecialist = (id: string | undefined) =>
  useQuery({ queryKey: qk.specialist(id ?? ""), queryFn: () => http.get<Specialist>(`/specialists/${id}`), enabled: !!id });

export const useReviews = (businessId: string | undefined, page = 1) =>
  useQuery({
    queryKey: qk.reviews(businessId ?? "", page),
    queryFn: () => http.get<Paginated<Review>>(`/businesses/${businessId}/reviews`, { page, limit: 10 }),
    enabled: !!businessId,
  });

export interface AvailabilityParams {
  branchId?: string;
  serviceId?: string;
  specialistId?: string;
  date?: string;
}

export const useAvailability = (params: AvailabilityParams) =>
  useQuery({
    queryKey: qk.availability(params),
    queryFn: () => http.get<Availability>("/availability", { ...params }),
    enabled: !!(params.branchId && params.serviceId && params.date),
    staleTime: 30_000,
  });

export const useClients = (businessId: string | undefined, params: { q?: string; page?: number }) =>
  useQuery({
    queryKey: qk.clients(businessId ?? "", params),
    queryFn: () => http.get<Paginated<Client>>(`/businesses/${businessId}/clients`, { ...params, limit: 50 }),
    enabled: !!businessId,
    placeholderData: keepPreviousData,
  });

export const useBranchHours = (branchId: string | undefined) =>
  useQuery({ queryKey: qk.hours("branch", branchId ?? ""), queryFn: () => http.get<WeekDayHours[]>(`/branches/${branchId}/working-hours`), enabled: !!branchId });

export const useSpecialistHours = (specialistId: string | undefined) =>
  useQuery({
    queryKey: qk.hours("specialist", specialistId ?? ""),
    queryFn: () => http.get<WeekDayHours[]>(`/specialists/${specialistId}/working-hours`),
    enabled: !!specialistId,
  });

export const useScheduleExceptions = (specialistId: string | undefined) =>
  useQuery({
    queryKey: qk.exceptions(specialistId ?? ""),
    queryFn: () => http.get<ScheduleException[]>(`/specialists/${specialistId}/schedule-exceptions`),
    enabled: !!specialistId,
  });

export const useLoyaltyProgram = (businessId: string | undefined) =>
  useQuery({
    queryKey: qk.loyaltyProgram(businessId ?? ""),
    queryFn: () => http.get<LoyaltyProgram | null>(`/businesses/${businessId}/loyalty-program`),
    enabled: !!businessId,
  });

// ── Mutations ─────────────────────────────────────────────────────────
export function useBusinessMutations(businessId?: string) {
  const qc = useQueryClient();
  const invalidate = (...keys: readonly unknown[][]) => Promise.all(keys.map((queryKey) => qc.invalidateQueries({ queryKey })));

  return {
    createBusiness: useMutation({
      mutationFn: (body: {
        name: string;
        description?: string;
        categoryId?: string;
        branch: { name: string; address: string; city: string; phone?: string; timezone: string };
      }) => http.post<BusinessDetail>("/businesses", body),
      onSuccess: () => invalidate(["me"], ["businesses"]),
    }),
    updateBusiness: useMutation({
      mutationFn: (body: Partial<BusinessDetail>) => http.patch<BusinessDetail>(`/businesses/${businessId}`, body),
      onSuccess: () => invalidate(["business"], ["businesses"]),
    }),
    createBranch: useMutation({
      mutationFn: (body: { name: string; address: string; city: string; phone?: string; timezone: string }) =>
        http.post<Branch>(`/businesses/${businessId}/branches`, body),
      onSuccess: () => invalidate(["branches"], ["business"]),
    }),
    updateBranch: useMutation({
      mutationFn: ({ id, ...body }: Partial<Branch> & { id: string }) => http.patch<Branch>(`/branches/${id}`, body),
      onSuccess: () => invalidate(["branches"], ["business"]),
    }),
    saveBranchHours: useMutation({
      mutationFn: ({ branchId, days }: { branchId: string; days: { dayOfWeek: number; isWorking: boolean; start?: string; end?: string }[] }) =>
        http.put<WeekDayHours[]>(`/branches/${branchId}/working-hours`, { days }),
      onSuccess: () => invalidate(["hours"], ["availability"]),
    }),
    createService: useMutation({
      mutationFn: (body: { name: string; category?: string; durationMinutes: number; price: number; description?: string }) =>
        http.post<Service>(`/businesses/${businessId}/services`, body),
      onSuccess: () => invalidate(["services"]),
    }),
    updateService: useMutation({
      mutationFn: ({ id, ...body }: { id: string; isActive?: boolean; name?: string; price?: number; durationMinutes?: number }) =>
        http.patch<Service>(`/services/${id}`, body),
      onSuccess: () => invalidate(["services"]),
    }),
    createSpecialist: useMutation({
      // temporaryPassword is set only when a new account was created for this email (shown once).
      mutationFn: (body: { email: string; fullName?: string; branchId: string; position: string; serviceIds: string[]; role: "SPECIALIST" | "MANAGER" }) =>
        // Creating a login + profile takes several round trips; a client timeout here would lose
        // the one-time password even though the server finished, so allow much longer.
        http.post<{ specialist: Specialist; temporaryPassword: string | null }>(`/businesses/${businessId}/specialists`, body, undefined, { timeout: 120_000 }),
      onSuccess: () => invalidate(["specialists"]),
    }),
    saveLoyaltyProgram: useMutation({
      mutationFn: (body: { name: string; pointsPerUnit: number; isActive: boolean }) =>
        http.put<LoyaltyProgram>(`/businesses/${businessId}/loyalty-program`, body),
      onSuccess: () => invalidate(["loyalty-program"]),
    }),
  };
}

export function useSpecialistMutations(specialistId?: string) {
  const qc = useQueryClient();
  const invalidate = (...keys: readonly unknown[][]) => Promise.all(keys.map((queryKey) => qc.invalidateQueries({ queryKey })));

  return {
    updateSpecialist: useMutation({
      mutationFn: (body: Partial<Pick<Specialist, "bio" | "position" | "serviceIds" | "employmentStatus">>) =>
        http.patch<Specialist>(`/specialists/${specialistId}`, body),
      onSuccess: () => invalidate(["specialist"], ["specialists"]),
    }),
    saveHours: useMutation({
      mutationFn: (days: { dayOfWeek: number; isWorking: boolean; start?: string; end?: string }[]) =>
        http.put<WeekDayHours[]>(`/specialists/${specialistId}/working-hours`, { days }),
      onSuccess: () => invalidate(["hours"], ["availability"]),
    }),
    addException: useMutation({
      mutationFn: (body: { type: ScheduleException["type"]; date: string; start?: string; end?: string; reason?: string }) =>
        http.post<ScheduleException>(`/specialists/${specialistId}/schedule-exceptions`, body),
      onSuccess: () => invalidate(["exceptions"], ["availability"]),
    }),
    deleteException: useMutation({
      mutationFn: (id: string) => http.delete<null>(`/schedule-exceptions/${id}`),
      onSuccess: () => invalidate(["exceptions"], ["availability"]),
    }),
  };
}
