"use client";

import Link from "next/link";
import { Button, EmptyState, ErrorState, LoadingRows, Skeleton } from "@/components/ui";
import { useBusinesses, useCategories } from "../api";
import { BusinessResultCard } from "./BusinessResultCard";
import styles from "@/app/(public)/page.module.scss";

export function HomeSections() {
  const categories = useCategories();
  const businesses = useBusinesses({ sort: "rating", limit: 3 });

  return (
    <>
      <nav className={styles.categories} aria-label="Категории">
        {categories.isPending
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} width={150} height={40} radius={20} />)
          : (categories.data ?? []).map((c) => (
              <Link key={c.id} href={`/search?category=${c.slug}`} className={styles.chip}>
                {c.name}
              </Link>
            ))}
      </nav>

      <section className={styles.section} aria-labelledby="studios">
        <div className={styles.sectionHead}>
          <h2 id="studios" className={styles.sectionTitle}>
            Студии на Slotly
          </h2>
          <Link href="/search" className={styles.sectionLink}>
            Весь каталог
          </Link>
        </div>
        {businesses.isError ? (
          <ErrorState error={businesses.error} onRetry={() => businesses.refetch()} />
        ) : businesses.isPending ? (
          <LoadingRows rows={2} height={208} />
        ) : businesses.data.items.length === 0 ? (
          <EmptyState
            icon="building"
            title="Студии появятся совсем скоро"
            description="Мы подключаем первых мастеров. Если вы принимаете клиентов — откройте запись у себя."
            action={<Button href="/for-business">Подключить студию</Button>}
          />
        ) : (
          <div className={styles.list}>
            {businesses.data.items.map((business) => (
              <BusinessResultCard key={business.id} business={business} />
            ))}
          </div>
        )}
      </section>

      <section className={styles.owners}>
        <div>
          <h2 className={styles.ownersTitle}>Принимаете клиентов?</h2>
          <p className={styles.ownersText}>Онлайн-запись, расписание команды и клиенты в одном кабинете. Клиенты записываются сами, двойных записей не бывает.</p>
        </div>
        <Button href="/for-business" variant="secondary">
          Подключить студию
        </Button>
      </section>
    </>
  );
}
