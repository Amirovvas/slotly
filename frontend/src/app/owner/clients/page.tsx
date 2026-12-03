"use client";

import { PageHeader } from "@/components/ui";
import { useClients } from "@/features/businesses/api";
import { ClientsView, useSearchState } from "@/features/dashboard/components/ClientsView";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import type { BusinessDetail } from "@/types/api-models";
import styles from "../../dashboard.module.scss";

function OwnerClients({ business }: { business: BusinessDetail }) {
  const search = useSearchState();
  const clients = useClients(business.id, { q: search.deferred || undefined });
  return (
    <>
      <PageHeader title="Клиенты" description={"История визитов и контакты"} />
      <ClientsView
        clients={clients.data?.items}
        isPending={clients.isPending}
        error={clients.error}
        onRetry={() => clients.refetch()}
        query={search.query}
        onQueryChange={search.setQuery}
      />
    </>
  );
}

export default function OwnerClientsPage() {
  return (
    <div className={styles.page}>
      <WithBusiness>{(b) => <OwnerClients business={b} />}</WithBusiness>
    </div>
  );
}
