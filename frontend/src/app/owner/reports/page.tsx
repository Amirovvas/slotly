"use client";

import { PageHeader } from "@/components/ui";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import { ReportsView } from "@/features/dashboard/components/ReportsView";
import styles from "../../dashboard.module.scss";

export default function OwnerReportsPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Аналитика" description="Выручка, визиты и популярные услуги." />
      <WithBusiness>{(b) => <ReportsView business={b} />}</WithBusiness>
    </div>
  );
}
