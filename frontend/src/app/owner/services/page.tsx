"use client";

import { PageHeader } from "@/components/ui";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import { ServicesManager } from "@/features/dashboard/components/ServicesManager";
import styles from "../../dashboard.module.scss";

export default function OwnerServicesPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Услуги" description="Каталог услуг: цены, длительность и доступность онлайн-записи." />
      <WithBusiness>{(b) => <ServicesManager businessId={b.id} currency={b.currency} />}</WithBusiness>
    </div>
  );
}
