"use client";

import { PageHeader } from "@/components/ui";
import { BranchesManager } from "@/features/dashboard/components/BranchesManager";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import styles from "../../dashboard.module.scss";

export default function OwnerBranchesPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Филиалы" description="Адреса, часовые пояса и часы работы." />
      <WithBusiness>{(b) => <BranchesManager business={b} />}</WithBusiness>
    </div>
  );
}
