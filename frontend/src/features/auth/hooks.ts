"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { http } from "@/lib/api/request";
import { qk } from "@/lib/query-keys";
import { createClient } from "@/lib/supabase/client";
import type { Me } from "@/types/api-models";

/** Current Supabase session (undefined while loading, null when signed out). */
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

/** Application profile, roles and memberships from GET /auth/me. */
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

/**
 * Where to send a user after sign-in. Roles come from OUR backend; the sign-up choice
 * (`requested_account_type` in Supabase metadata) is only a routing hint so an owner who
 * hasn't created a studio yet lands on the onboarding instead of the customer area.
 * It grants nothing — the API checks every permission itself.
 */
export function homeFor(me: Me | undefined, session?: Session | null) {
  if (!me) return "/customer/appointments";
  if (me.memberships.some((m) => m.role === "OWNER" || m.role === "MANAGER") || me.roles.includes("BUSINESS_OWNER")) return "/owner";
  if (me.employees.length > 0) return "/specialist";
  if (session?.user.user_metadata?.requested_account_type === "BUSINESS_OWNER") return "/owner";
  return "/customer/appointments";
}

/** Staff (owner/manager/specialist) work only in their dashboard, not in the customer area. */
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

/** Business the owner/manager is working with (first managed membership). */
export function useManagedBusiness() {
  const me = useMe();
  const membership = me.data?.memberships.find((m) => m.role === "OWNER" || m.role === "MANAGER");
  return { ...me, businessId: membership?.businessId, businessName: membership?.businessName, membershipRole: membership?.role };
}

/** Specialist record of the current user (first active employment). */
export function useOwnSpecialist() {
  const me = useMe();
  const employee = me.data?.employees[0];
  return { ...me, specialistId: employee?.id, employee };
}
