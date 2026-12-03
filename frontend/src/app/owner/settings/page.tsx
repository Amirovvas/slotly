"use client";

import { PageHeader } from "@/components/ui";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import { SettingsView } from "@/features/dashboard/components/SettingsView";
import styles from "../../dashboard.module.scss";

export default function OwnerSettingsPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Настройки" description="Профиль бизнеса, правила записи и программа лояльности." />
      <WithBusiness>{(b) => <SettingsView key={b.id} business={b} />}</WithBusiness>
    </div>
  );
}
