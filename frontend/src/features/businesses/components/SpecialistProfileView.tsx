"use client";

import Link from "next/link";
import { Avatar, Button, Card, EmptyState, ErrorState, Icon, LoadingRows } from "@/components/ui";
import { isStatus } from "@/lib/api/errors";
import { formatDuration, formatMoney } from "@/lib/format";
import { useBusiness, useServices, useSpecialist } from "../api";
import styles from "@/app/(public)/specialists/[id]/page.module.scss";

export function SpecialistProfileView({ id }: { id: string }) {
  const specialist = useSpecialist(id);
  const business = useBusiness(specialist.data?.businessId);
  const services = useServices(specialist.data?.businessId);

  if (specialist.isError) {
    return isStatus(specialist.error, 404) ? (
      <EmptyState icon="user" title="Мастер не найден" action={<Button href="/search">В каталог</Button>} />
    ) : (
      <ErrorState error={specialist.error} onRetry={() => specialist.refetch()} />
    );
  }
  if (specialist.isPending) return <LoadingRows rows={2} height={160} />;

  const sp = specialist.data;
  const own = (services.data ?? []).filter((s) => sp.serviceIds.includes(s.id));
  const slug = business.data?.slug;

  return (
    <div className={styles.page}>
      <p className={styles.breadcrumbs}>
        <Link href="/search">Каталог</Link>
        {slug && (
          <>
            {" "}
            / <Link href={`/businesses/${slug}`}>{business.data?.name}</Link>
          </>
        )}{" "}
        / <span>{sp.fullName}</span>
      </p>

      <Card padding="lg" className={styles.hero}>
        <Avatar name={sp.fullName} src={sp.avatarUrl} size={112} />
        <div className={styles.heroText}>
          <h1 className={styles.name}>{sp.fullName}</h1>
          <p className={styles.role}>
            {sp.position}
            {business.data && (
              <>
                {" "}в{" "}
                <Link href={`/businesses/${business.data.slug}`} className={styles.link}>
                  {business.data.name}
                </Link>
              </>
            )}
            {", "}
            {sp.branch.name}
          </p>
          {sp.bio && <p className={styles.bio}>{sp.bio}</p>}
        </div>
        {slug && (
          <Button href={`/book/${slug}?specialist=${sp.id}`} size="lg" className={styles.cta}>
            Записаться
          </Button>
        )}
      </Card>

      <Card padding="lg">
        <h2 className={styles.sectionTitle}>Услуги мастера</h2>
        {services.isPending ? (
          <LoadingRows rows={2} height={56} />
        ) : own.length === 0 ? (
          <p className={styles.bio}>Услуги пока не назначены.</p>
        ) : (
          <ul className={styles.services}>
            {own.map((s) => (
              <li key={s.id}>
                <div>
                  <p className={styles.serviceName}>{s.name}</p>
                  <p className={styles.serviceMeta}>
                    <Icon name="clockSm" size={14} />
                    {formatDuration(s.durationMinutes)}
                  </p>
                </div>
                <span className={styles.price}>{Number(s.price) === 0 ? "Бесплатно" : formatMoney(s.price, business.data?.currency)}</span>
                {slug && (
                  <Button href={`/book/${slug}?service=${s.id}&specialist=${sp.id}`} variant="secondary" size="sm">
                    Выбрать
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
