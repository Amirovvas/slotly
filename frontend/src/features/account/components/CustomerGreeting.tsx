"use client";

import { Avatar, Skeleton } from "@/components/ui";
import { useMe } from "@/features/auth/hooks";
import styles from "@/app/(app)/customer/layout.module.scss";

export function CustomerGreeting() {
  const me = useMe();
  return (
    <div className={styles.head}>
      {me.data ? <Avatar name={me.data.fullName} src={me.data.avatarUrl} size={56} /> : <Skeleton width={56} height={56} radius={28} />}
      <div>
        <p className={styles.hello}>Добрый день,</p>
        <p className={styles.name}>{me.data?.fullName ?? <Skeleton width={200} height={28} />}</p>
      </div>
    </div>
  );
}
