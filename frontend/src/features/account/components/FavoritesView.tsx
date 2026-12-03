"use client";

import Link from "next/link";
import { Button, Card, CoverImage, EmptyState, ErrorState, LoadingRows, Rating } from "@/components/ui";
import { useFavorites, useToggleFavorite } from "../api";
import styles from "./FavoritesView.module.scss";

export function FavoritesView() {
  const favorites = useFavorites();
  const toggle = useToggleFavorite();

  if (favorites.isError) return <ErrorState error={favorites.error} onRetry={() => favorites.refetch()} />;
  if (favorites.isPending) return <LoadingRows rows={2} height={120} />;
  if (favorites.data.length === 0) {
    return <EmptyState icon="heart" title="В избранном пусто" description="Нажмите на сердечко у студии, чтобы сохранить её здесь." action={<Button href="/search">В каталог</Button>} />;
  }

  return (
    <div className={styles.grid}>
      {favorites.data.map(({ business: b }) => (
        <Card key={b.id} padding="none" className={styles.card}>
          <Link href={`/businesses/${b.slug}`} className={styles.media}>
            <CoverImage src={b.coverUrl} sizes="(min-width: 1024px) 33vw, 100vw" />
          </Link>
          <div className={styles.body}>
            <Link href={`/businesses/${b.slug}`} className={styles.name}>
              {b.name}
            </Link>
            {b.category && <p className={styles.meta}>{b.category.name}</p>}
            <Rating value={Number(b.averageRating)} count={b.reviewsCount} />
            <div className={styles.actions}>
              <Button href={`/book/${b.slug}`} size="sm">
                Записаться
              </Button>
              <Button
                variant="ghost"
                size="sm"
                iconLeft="heart"
                loading={toggle.isPending && toggle.variables?.businessId === b.id}
                onClick={() => toggle.mutate({ businessId: b.id, favorite: false })}
              >
                Убрать
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
