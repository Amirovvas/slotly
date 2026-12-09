"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { isStatus } from "@/lib/api/errors";
import { http } from "@/lib/api/request";
import { qk } from "@/lib/query-keys";
import type { Me } from "@/types/api-models";
import { useSelectedBusinessId } from "./selected-business";

async function fetchMe(): Promise<Me | null> {
  try {
    return await http.get<Me>("/auth/me");
  } catch (err) {
    if (isStatus(err, 401)) return null;
    throw err;
  }
}

export function useMe() {
  const query = useQuery({ queryKey: qk.me, queryFn: fetchMe, staleTime: 5 * 60_000 });
  return { ...query, data: query.data ?? undefined, isSignedIn: !!query.data, isResolving: query.isPending };
}

export function homeFor(me: Me | undefined) {
  if (!me) return "/customer/appointments";
  if (me.memberships.some((m) => m.role === "OWNER" || m.role === "MANAGER") || me.roles.includes("BUSINESS_OWNER")) return "/owner";
  if (me.employees.length > 0) return "/specialist";
  return "/customer/appointments";
}

export function isStaffHome(path: string) {
  return path === "/owner" || path === "/specialist";
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { email: string; password: string }) => http.post<Me>("/auth/login", values),
    onSuccess: (me) => queryClient.setQueryData(qk.me, me),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { email: string; password: string; fullName: string; phone?: string; accountType: "CUSTOMER" | "BUSINESS_OWNER" }) =>
      http.post<Me>("/auth/register", values),
    onSuccess: (me) => queryClient.setQueryData(qk.me, me),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (values: { currentPassword: string; newPassword: string }) => http.post<null>("/auth/change-password", values),
  });
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return async () => {
    await http.post("/auth/logout").catch(() => undefined);
    queryClient.clear();
    router.push("/login");
    router.refresh();
  };
}

export function useManagedBusiness() {
  const me = useMe();
  const selectedId = useSelectedBusinessId();
  const managed = (me.data?.memberships ?? []).filter((m) => m.role === "OWNER" || m.role === "MANAGER");
  const membership = managed.find((m) => m.businessId === selectedId) ?? managed[0];
  return {
    ...me,
    managed,
    membership,
    businessId: membership?.businessId,
    businessName: membership?.businessName,
    membershipRole: membership?.role,
  };
}

export function useOwnSpecialist() {
  const me = useMe();
  const employee = me.data?.employees[0];
  return { ...me, specialistId: employee?.id, employee };
}
