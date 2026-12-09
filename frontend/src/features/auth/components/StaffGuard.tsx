"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Logo, Skeleton } from "@/components/ui";
import { homeFor, isStaffHome, useMe } from "@/features/auth/hooks";
import styles from "./StaffGuard.module.scss";

const STAFF_ALLOWED = ["/owner", "/specialist", "/help", "/terms", "/privacy", "/account", "/reset-password"];

const isAllowed = (path: string) => STAFF_ALLOWED.some((p) => path === p || path.startsWith(`${p}/`));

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
  return (
    <div className={styles.cover} role="status" aria-label="Открываем кабинет">
      <Logo />
      <Skeleton width={240} height={12} />
    </div>
  );
}
