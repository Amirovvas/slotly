"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Button, CoverImage, Icon, Rating, Skeleton } from "@/components/ui";
import { useFavorites, useToggleFavorite } from "@/features/account/api";
import { useMe } from "@/features/auth/hooks";
import { tomorrowIn } from "@/lib/dates";
import { capitalize, formatDayLong, formatDuration, formatMoney, parseDay, todayInZone } from "@/lib/format";
import type { BusinessListItem } from "@/types/api-models";
import { useAvailability } from "../api";
import styles from "./BusinessResultCard.module.scss";

/** Figma "Service directory" result card: 1052 × 208, with live next slots. */
export function BusinessResultCard({ business, date }: { business: BusinessListItem; date?: string }) {
  const service = business.services[0];
  const branch = business.branches[0];
  const day = branch ? (date ?? tomorrowIn(branch.timezone)) : undefined;
  const dayLabel = !branch || !day ? "Завтра" : dayName(day, branch.timezone);

  const availability = useAvailability({ branchId: branch?.id, serviceId: service?.id, date: day });
  const slots = (availability.data?.specialists ?? [])
    .flatMap((s) => s.slots.map((slot) => ({ ...slot, specialistId: s.specialistId })))
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .filter((slot, i, all) => all.findIndex((x) => x.time === slot.time) === i)
    .slice(0, 3);
  const [selected, setSelected] = useState<string | null>(null);

  const { isSignedIn } = useMe();
  const favorites = useFavorites(isSignedIn);
  const toggleFavorite = useToggleFavorite();
  const isFavorite = favorites.data?.some((f) => f.business.id === business.id) ?? false;

  const chosen = slots.find((s) => s.startAt === selected);
  const bookHref = service
    ? `/book/${business.slug}?service=${service.id}${chosen ? `&specialist=${chosen.specialistId}&startAt=${encodeURIComponent(chosen.startAt)}` : ""}`
    : `/businesses/${business.slug}`;

  return (
    <article className={styles.card}>
      <Link href={`/businesses/${business.slug}`} className={styles.media} tabIndex={-1} aria-hidden="true">
        <CoverImage src={business.coverUrl} sizes="(min-width: 768px) 240px, 100vw" />
      </Link>

      <div className={styles.info}>
        <Link href={`/businesses/${business.slug}`} className={styles.name}>
          {business.name}
        </Link>
        <p className={styles.meta}>{[business.category?.name, branch?.address, branch?.city].filter(Boolean).join(" · ")}</p>
        <Rating value={Number(business.averageRating)} count={business.reviewsCount} className={styles.rating} />

        {service && (
          <>
            <p className={styles.service}>{service.name}</p>
            <div className={styles.bottom}>
              <span className={styles.duration}>
                <Icon name="clockSm" size={15} />
                {formatDuration(service.durationMinutes)}
              </span>
              <span className={styles.price}>{formatMoney(service.price, business.currency)}</span>
            </div>
          </>
        )}
      </div>

      <div className={styles.availability}>
        <div className={styles.availabilityHead}>
          <div>
            <p className={styles.day}>{dayLabel}</p>
            <p className={styles.dayHint}>Ближайшее свободное время</p>
          </div>
          {isSignedIn && (
            <button
              type="button"
              className={clsx(styles.favorite, isFavorite && styles.favoriteActive)}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? "Убрать из избранного" : "Добавить в избранное"}
              disabled={toggleFavorite.isPending}
              onClick={() => toggleFavorite.mutate({ businessId: business.id, favorite: !isFavorite })}
            >
              <Icon name="heart" size={20} />
            </button>
          )}
        </div>
        <div className={styles.slots}>
          {availability.isPending && service && branch ? (
            Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={36} />)
          ) : slots.length === 0 ? (
            <p className={styles.noSlots}>Свободных окон на этот день нет</p>
          ) : (
            slots.map((slot) => (
              <button
                key={slot.startAt}
                type="button"
                className={clsx(styles.slot, selected === slot.startAt && styles.slotSelected)}
                aria-pressed={selected === slot.startAt}
                onClick={() => setSelected(slot.startAt)}
              >
                {slot.time}
              </button>
            ))
          )}
        </div>
        <Button href={bookHref} size="lg" fullWidth className={styles.cta}>
          Подробнее и запись
        </Button>
      </div>
    </article>
  );
}

/** "Сегодня" / "Завтра" / "Суббота, 5 декабря" for a branch-local day. */
function dayName(day: string, timeZone: string) {
  if (day === todayInZone(timeZone)) return "Сегодня";
  if (day === tomorrowIn(timeZone)) return "Завтра";
  return capitalize(formatDayLong(parseDay(day)));
}
