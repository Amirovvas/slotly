"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Logo, Skeleton } from "@/components/ui";
import { homeFor, isStaffHome, useMe } from "@/features/auth/hooks";
import styles from "./StaffGuard.module.scss";

// Pages a signed-in owner/specialist may still open outside their dashboard
// (the dashboard links to help and the legal pages).
const STAFF_ALLOWED = ["/owner", "/specialist", "/help", "/terms", "/privacy", "/account", "/reset-password"];

const isAllowed = (path: string) => STAFF_ALLOWED.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Owners, managers and specialists see only their own dashboard: any other page
 * (home, catalog, studio pages, booking, customer area) sends them home.
 * Mounted once in the root layout. UX routing only — the API authorises every request.
 */
export function StaffGuard() {
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();
  const home = me.data ? homeFor(me.data, me.session) : null;
  const redirect = home !== null && isStaffHome(home) && !isAllowed(pathname);

  useEffect(() => {
    if (redirect && home) router.replace(home);
  }, [redirect, home, router]);

  if (!redirect) return null;
  // Cover the page underneath while the redirect happens, so it never flashes.
  return (
    <div className={styles.cover} role="status" aria-label="Открываем кабинет">
      <Logo />
      <Skeleton width={240} height={12} />
    </div>
  );
}
