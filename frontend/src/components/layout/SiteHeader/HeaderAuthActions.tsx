"use client";

import Link from "next/link";
import { Avatar, Button, Skeleton } from "@/components/ui";
import { homeFor, useMe } from "@/features/auth/hooks";
import styles from "./SiteHeader.module.scss";

/** Login/Register for guests, account link for signed-in users. */
export function HeaderAuthActions({ variant }: { variant: "marketplace" | "app" }) {
  const me = useMe();

  if (me.session === undefined) return <Skeleton width={200} height={44} />;

  if (!me.isSignedIn) {
    return variant === "marketplace" ? (
      <>
        <Button href="/login" variant="secondary" size="lg" className={styles.login}>
          Войти
        </Button>
        <Button href="/register" size="lg" className={styles.signup}>
          Регистрация
        </Button>
      </>
    ) : (
      <Button href="/login" variant="secondary" size="lg" className={styles.account}>
        Войти
      </Button>
    );
  }

  return (
    <Link href={homeFor(me.data, me.session)} className={styles.accountLink}>
      <Avatar name={me.data?.fullName ?? "?"} src={me.data?.avatarUrl} size={36} />
      <span>{me.data?.fullName.split(" ")[0] ?? "Кабинет"}</span>
    </Link>
  );
}
