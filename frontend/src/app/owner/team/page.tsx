"use client";

import { PageHeader } from "@/components/ui";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import { TeamManager } from "@/features/dashboard/components/TeamManager";
import styles from "../../dashboard.module.scss";

export default function OwnerTeamPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Команда" description="Мастера, их услуги и доступность." />
      <WithBusiness>{(b) => <TeamManager business={b} />}</WithBusiness>
    </div>
  );
}
