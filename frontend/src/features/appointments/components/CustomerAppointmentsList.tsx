"use client";

import { useState } from "react";
import { Button, EmptyState, ErrorState, LoadingRows } from "@/components/ui";
import { useAppointments } from "../api";
import { CustomerAppointmentCard } from "./CustomerAppointmentCard";
import styles from "@/app/(app)/customer/customer.module.scss";

/** Upcoming (active, in the future) or past/cancelled appointments of the current customer. */
export function CustomerAppointmentsList({ mode }: { mode: "upcoming" | "past" }) {
  // "now" is fixed per mount so the query key stays stable.
  const [now] = useState(() => new Date().toISOString());
  const query = useAppointments(
    mode === "upcoming"
      ? { scope: "customer", status: "PENDING,CONFIRMED", from: now, order: "asc" }
      : { scope: "customer", to: now, order: "desc" },
  );
  const extraCancelled = useAppointments({ scope: "customer", status: "CANCELLED", from: now, order: "desc" }, mode === "past");

  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (query.isPending) return <LoadingRows rows={3} height={150} />;

  const items = mode === "past" ? [...(extraCancelled.data?.items ?? []), ...query.data.items] : query.data.items;

  if (items.length === 0) {
    return mode === "upcoming" ? (
      <EmptyState
        title="Пока нет записей"
        description="Найдите мастера и выберите удобное время — это займёт минуту."
        action={<Button href="/search">Найти мастера</Button>}
      />
    ) : (
      <EmptyState icon="clockSm" title="История пуста" description="Здесь появятся прошедшие и отменённые визиты." />
    );
  }

  return (
    <div className={styles.list}>
      {items.map((a) => (
        <CustomerAppointmentCard key={a.id} appointment={a} />
      ))}
    </div>
  );
}
