"use client";

import Link from "next/link";
import { Avatar, Button, Card, CoverImage, EmptyState, ErrorState, Icon, LoadingRows, Rating, Skeleton } from "@/components/ui";
import { useFavorites, useToggleFavorite } from "@/features/account/api";
import { useMe } from "@/features/auth/hooks";
import { ReviewCard, Stars } from "@/features/reviews/components/ReviewCard";
import { isStatus } from "@/lib/api/errors";
import { formatDuration, formatMoney, formatRating, pluralize } from "@/lib/format";
import { useBranchHours, useBusiness, useReviews, useServices, useSpecialists } from "../api";
import styles from "@/app/(public)/businesses/[slug]/page.module.scss";

const weekday = ["", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function BusinessProfileView({ slug }: { slug: string }) {
  const business = useBusiness(slug);
  const id = business.data?.id;
  const services = useServices(id);
  const team = useSpecialists(id);
  const reviews = useReviews(id);
  const branch = business.data?.branches[0];
  const hours = useBranchHours(branch?.id);

  const { isSignedIn } = useMe();
  const favorites = useFavorites(isSignedIn);
  const toggleFavorite = useToggleFavorite();
  const isFavorite = favorites.data?.some((f) => f.business.id === id) ?? false;

  if (business.isError) {
    return isStatus(business.error, 404) ? (
      <EmptyState icon="search" title="Студия не найдена" description="Возможно, она больше не принимает записи." action={<Button href="/search">В каталог</Button>} />
    ) : (
      <ErrorState error={business.error} onRetry={() => business.refetch()} />
    );
  }
  if (business.isPending) return <LoadingRows rows={3} height={200} />;

  const b = business.data;
  const groups = [...new Set((services.data ?? []).map((s) => s.category ?? "Услуги"))];

  return (
    <div className={styles.page}>
      <p className={styles.breadcrumbs}>
        <Link href="/search">Каталог</Link> / <span>{b.name}</span>
      </p>

      <div className={styles.gallery}>
        <div className={styles.galleryMain}>
          <CoverImage src={b.coverUrl} alt={`Интерьер ${b.name}`} priority sizes="(min-width: 1024px) 66vw, 100vw" />
        </div>
        <div className={styles.galleryAside}>
          <div className={styles.galleryThumb}>
            <CoverImage src={b.logoUrl} sizes="33vw" />
          </div>
          <div className={styles.galleryThumb}>
            <CoverImage src={null} sizes="33vw" />
          </div>
        </div>
      </div>

      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{b.name}</h1>
          <p className={styles.meta}>{[b.category?.name, branch?.address, branch?.city].filter(Boolean).join(", ")}</p>
          <Rating value={Number(b.averageRating)} count={b.reviewsCount} format="verified" className={styles.rating} />
        </div>
        <div className={styles.headerActions}>
          {isSignedIn && (
            <Button
              variant={isFavorite ? "soft" : "secondary"}
              iconLeft="heart"
              loading={toggleFavorite.isPending}
              onClick={() => id && toggleFavorite.mutate({ businessId: id, favorite: !isFavorite })}
            >
              {isFavorite ? "В избранном" : "В избранное"}
            </Button>
          )}
          <Button href={`/book/${b.slug}`}>Записаться</Button>
        </div>
      </header>

      <div className={styles.layout}>
        <div className={styles.content}>
          {b.description && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>О студии</h2>
              <p className={styles.about}>{b.description}</p>
            </section>
          )}

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Услуги</h2>
            {services.isPending ? (
              <LoadingRows rows={3} height={64} />
            ) : services.isError ? (
              <ErrorState compact error={services.error} onRetry={() => services.refetch()} />
            ) : services.data.length === 0 ? (
              <p className={styles.about}>Студия ещё не добавила услуги.</p>
            ) : (
              groups.map((group) => (
                <div key={group} className={styles.serviceGroup}>
                  <h3 className={styles.groupTitle}>{group}</h3>
                  <ul>
                    {services.data
                      .filter((s) => (s.category ?? "Услуги") === group)
                      .map((service) => (
                        <li key={service.id} className={styles.service}>
                          <div>
                            <p className={styles.serviceName}>{service.name}</p>
                            {service.description && <p className={styles.serviceDescription}>{service.description}</p>}
                            <p className={styles.serviceDuration}>
                              <Icon name="clockSm" size={15} />
                              {formatDuration(service.durationMinutes)}
                            </p>
                          </div>
                          <p className={styles.servicePrice}>{Number(service.price) === 0 ? "Бесплатно" : formatMoney(service.price, b.currency)}</p>
                          <Button href={`/book/${b.slug}?service=${service.id}`} variant="secondary" size="md">
                            Записаться
                          </Button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Мастера</h2>
            {team.isPending ? (
              <Skeleton height={160} />
            ) : (team.data ?? []).length === 0 ? (
              <p className={styles.about}>Команда скоро появится.</p>
            ) : (
              <div className={styles.team}>
                {team.data!.map((sp) => (
                  <Link key={sp.id} href={`/specialists/${sp.id}`} className={styles.member}>
                    <Avatar name={sp.fullName} src={sp.avatarUrl} size={64} />
                    <p className={styles.memberName}>{sp.fullName}</p>
                    <p className={styles.memberRole}>{sp.position}</p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className={styles.section}>
            <div className={styles.reviewsHead}>
              <h2 className={styles.sectionTitle}>Отзывы</h2>
              <div className={styles.score}>
                <span className={styles.scoreValue}>{formatRating(b.averageRating)}</span>
                <div>
                  <Stars value={Number(b.averageRating)} />
                  <p className={styles.scoreCount}>
                    {b.reviewsCount} {pluralize(b.reviewsCount, ["отзыв", "отзыва", "отзывов"])} после визитов
                  </p>
                </div>
              </div>
            </div>
            {reviews.isPending ? (
              <LoadingRows rows={2} height={90} />
            ) : (reviews.data?.items ?? []).length === 0 ? (
              <p className={styles.about}>Пока нет отзывов.</p>
            ) : (
              reviews.data!.items.map((r) => <ReviewCard key={r.id} review={r} />)
            )}
          </section>
        </div>

        <aside className={styles.aside}>
          <Card padding="lg" className={styles.infoCard}>
            {branch && (
              <p className={styles.infoRow}>
                <Icon name="pin" size={18} />
                {branch.city}, {branch.address}
              </p>
            )}
            {branch?.phone && (
              <p className={styles.infoRow}>
                <Icon name="phone" size={18} />
                {branch.phone}
              </p>
            )}
            {hours.data && hours.data.length > 0 && (
              <div className={styles.hours}>
                <p className={styles.hoursTitle}>Часы работы</p>
                <dl>
                  {hours.data.map((d) => (
                    <div key={d.dayOfWeek}>
                      <dt>{weekday[d.dayOfWeek]}</dt>
                      <dd>{d.isWorking ? `${d.start}–${d.end}` : "Выходной"}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <Button href={`/book/${b.slug}`} size="xl" fullWidth>
              Выбрать время
            </Button>
            <p className={styles.cancelNote}>Бесплатная отмена за {b.cancellationWindowHours} ч до визита</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
