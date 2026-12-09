"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ErrorState, Logo, Skeleton } from "@/components/ui";
import { homeFor, useMe } from "@/features/auth/hooks";
import styles from "../not-found.module.scss";

export default function AccountRedirectPage() {
  const router = useRouter();
  const me = useMe();

  useEffect(() => {
    if (me.isResolving) return;
    if (!me.data) router.replace("/login");
    else router.replace(homeFor(me.data));
  }, [me.isResolving, me.data, router]);

  return (
    <div className={styles.page}>
      <Logo />
      {me.isError ? <ErrorState error={me.error} onRetry={() => me.refetch()} /> : <Skeleton width={240} height={12} />}
    </div>
  );
}
