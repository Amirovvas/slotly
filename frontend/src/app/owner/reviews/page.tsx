"use client";

import { PageHeader } from "@/components/ui";
import { WithBusiness } from "@/features/dashboard/components/OwnerPage";
import { ReviewsManager } from "@/features/dashboard/components/ReviewsManager";
import styles from "../../dashboard.module.scss";

export default function OwnerReviewsPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Отзывы" description="Отзывы оставляют только клиенты с завершённым визитом — все они проверенные." />
      <WithBusiness>{(b) => <ReviewsManager business={b} />}</WithBusiness>
    </div>
  );
}
