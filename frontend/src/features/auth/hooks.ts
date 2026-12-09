"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { http } from "@/lib/api/request";
import { qk } from "@/lib/query-keys";
import { createClient } from "@/lib/supabase/client";
import type { Me } from "@/types/api-models";
import { useSelectedBusinessId } from "./selected-business";

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  return session;
}

export function useMe() {
  const session = useSession();
  const query = useQuery({
    queryKey: [...qk.me, session?.user.id],
    queryFn: () => http.get<Me>("/auth/me"),
    enabled: !!session,
    staleTime: 5 * 60_000,
  });
  return { ...query, session, isSignedIn: !!session, isResolving: session === undefined || (!!session && query.isPending) };
}

export function homeFor(me: Me | undefined, session?: Session | null) {
  if (!me) return "/customer/appointments";
  if (me.memberships.some((m) => m.role === "OWNER" || m.role === "MANAGER") || me.roles.includes("BUSINESS_OWNER")) return "/owner";
  if (me.employees.length > 0) return "/specialist";
  if (session?.user.user_metadata?.requested_account_type === "BUSINESS_OWNER") return "/owner";
  return "/customer/appointments";
}

export function isStaffHome(path: string) {
  return path === "/owner" || path === "/specialist";
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return async () => {
    await createClient().auth.signOut();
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
