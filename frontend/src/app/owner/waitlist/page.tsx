"use client";

import { PageHeader } from "@/components/ui";
import { WaitlistView } from "@/features/account/components/WaitlistView";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import styles from "../../dashboard.module.scss";

export default function OwnerWaitlistPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Лист ожидания"
        description="Когда запись отменяется, подходящему клиенту автоматически уходит предложение, а слот резервируется на 30 минут."
      />
      <WithBusiness>{(b) => <WaitlistView businessId={b.id} />}</WithBusiness>
    </div>
  );
}
