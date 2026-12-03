"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ErrorState, Logo, Skeleton } from "@/components/ui";
import { homeFor, useMe } from "@/features/auth/hooks";
import styles from "../not-found.module.scss";

/** Post-login router: sends the user to their area based on roles from the API. */
export default function AccountRedirectPage() {
  const router = useRouter();
  const me = useMe();

  useEffect(() => {
    if (me.session === null) router.replace("/login");
    else if (me.data) router.replace(homeFor(me.data, me.session));
  }, [me.session, me.data, router]);

  return (
    <div className={styles.page}>
      <Logo />
      {me.isError ? <ErrorState error={me.error} onRetry={() => me.refetch()} /> : <Skeleton width={240} height={12} />}
    </div>
  );
}
