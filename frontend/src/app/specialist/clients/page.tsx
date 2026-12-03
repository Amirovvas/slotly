"use client";

import { useMemo, useState } from "react";
import { ClientOnly, LoadingRows, PageHeader } from "@/components/ui";
import { useAppointments } from "@/features/appointments/api";
import { ClientsView, useSearchState } from "@/features/dashboard/components/ClientsView";
import type { Client } from "@/types/api-models";
import styles from "../../dashboard.module.scss";

// Reads the current time for the "last 6 months" window → browser only.
export default function SpecialistClientsPage() {
  return (
    <ClientOnly fallback={<LoadingRows rows={3} height={120} />}>
      <SpecialistClients />
    </ClientOnly>
  );
}

/** Specialist's clients are derived from their own appointments. */
function SpecialistClients() {
  const [since] = useState(() => new Date(Date.now() - 180 * 86_400_000).toISOString());
  const list = useAppointments({ scope: "specialist", from: since, order: "desc", limit: 100 });
  const search = useSearchState();

  const clients = useMemo<Client[] | undefined>(() => {
    if (!list.data) return undefined;
    const map = new Map<string, Client>();
    for (const a of list.data.items) {
      const c = map.get(a.customer.id) ?? {
        id: a.customer.id,
        fullName: a.customer.fullName,
        email: a.customer.email,
        phone: a.customer.phone,
        avatarUrl: null,
        visits: 0,
        bookings: 0,
        lastVisitAt: null,
      };
      c.bookings += 1;
      if (a.status === "COMPLETED") c.visits += 1;
      if (!c.lastVisitAt || a.startAt > c.lastVisitAt) c.lastVisitAt = a.startAt;
      map.set(c.id, c);
    }
    const q = search.deferred.toLowerCase();
    return [...map.values()].filter((c) => !q || `${c.fullName} ${c.email} ${c.phone ?? ""}`.toLowerCase().includes(q));
  }, [list.data, search.deferred]);

  return (
    <div className={styles.page}>
      <PageHeader title="Мои клиенты" description="Клиенты, которые записывались к вам за последние полгода." />
      <ClientsView
        clients={clients}
        isPending={list.isPending}
        error={list.error}
        onRetry={() => list.refetch()}
        query={search.query}
        onQueryChange={search.setQuery}
      />
    </div>
  );
}
