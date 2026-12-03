"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http } from "@/lib/api/request";
import { qk } from "@/lib/query-keys";
import type {
  Favorite,
  LoyaltyBalance,
  LoyaltyTransaction,
  Me,
  Notification,
  Paginated,
  WaitlistEntry,
} from "@/types/api-models";

// ── Profile ───────────────────────────────────────────────────────────
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { fullName?: string; phone?: string | null }) => http.patch<Me>("/users/me", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.me }),
  });
}

// ── Favorites ─────────────────────────────────────────────────────────
export const useFavorites = (enabled = true) =>
  useQuery({ queryKey: qk.favorites, queryFn: () => http.get<Favorite[]>("/favorites"), enabled });

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ businessId, favorite }: { businessId: string; favorite: boolean }) =>
      favorite ? http.post<null>(`/favorites/${businessId}`) : http.delete<null>(`/favorites/${businessId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.favorites }),
  });
}

// ── Notifications ─────────────────────────────────────────────────────
export const useNotifications = (params: { unreadOnly?: boolean; page?: number } = {}, enabled = true) =>
  useQuery({
    queryKey: qk.notifications(params),
    queryFn: () => http.get<Paginated<Notification> & { unread: number }>("/notifications", { limit: 30, ...params }),
    enabled,
    refetchInterval: 60_000,
  });

export function useNotificationMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["notifications"] });
  return {
    markRead: useMutation({ mutationFn: (id: string) => http.patch<null>(`/notifications/${id}/read`), onSuccess: refresh }),
    markAllRead: useMutation({ mutationFn: () => http.patch<{ updated: number }>("/notifications/read-all"), onSuccess: refresh }),
  };
}

// ── Reviews ───────────────────────────────────────────────────────────
export function useReviewMutations() {
  const qc = useQueryClient();
  return {
    create: useMutation({
      mutationFn: (body: { appointmentId: string; businessId: string; rating: number; comment?: string }) => http.post("/reviews", body),
      onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ["appointments"] }), qc.invalidateQueries({ queryKey: ["reviews"] })]),
    }),
    reply: useMutation({
      mutationFn: ({ id, reply }: { id: string; reply: string }) => http.post(`/reviews/${id}/reply`, { reply }),
      onSuccess: () => qc.invalidateQueries({ queryKey: ["reviews"] }),
    }),
  };
}

// ── Waitlist ──────────────────────────────────────────────────────────
export const useWaitlist = (businessId?: string, enabled = true) =>
  useQuery({ queryKey: qk.waitlist(businessId), queryFn: () => http.get<WaitlistEntry[]>("/waitlist", { businessId }), enabled });

export function useWaitlistMutations() {
  const qc = useQueryClient();
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["waitlist"] }), qc.invalidateQueries({ queryKey: ["appointments"] })]);
  return {
    join: useMutation({
      mutationFn: (body: { branchId: string; serviceId: string; specialistId?: string; preferredDate: string; preferredTimeStart: string; preferredTimeEnd: string }) =>
        http.post<WaitlistEntry>("/waitlist", body),
      onSuccess: refresh,
    }),
    leave: useMutation({ mutationFn: (id: string) => http.delete<null>(`/waitlist/${id}`), onSuccess: refresh }),
    accept: useMutation({ mutationFn: (id: string) => http.post(`/waitlist/${id}/accept`), onSuccess: refresh }),
  };
}

// ── Loyalty ───────────────────────────────────────────────────────────
export const useLoyaltyBalances = () => useQuery({ queryKey: qk.loyalty, queryFn: () => http.get<LoyaltyBalance[]>("/loyalty") });

export const useLoyaltyTransactions = (params: { businessId?: string; page?: number } = {}) =>
  useQuery({
    queryKey: qk.loyaltyTransactions(params),
    queryFn: () => http.get<Paginated<LoyaltyTransaction>>("/loyalty/transactions", { limit: 50, ...params }),
  });
