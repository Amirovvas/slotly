import clsx from "clsx";
import { formatRating, pluralize } from "@/lib/format";
import { Icon } from "../Icon/Icon";
import styles from "./Rating.module.scss";

interface RatingProps {
  value: number;
  count?: number;
  /** "short" = 4,9  (248 отзывов) · "verified" = 4,9 · 248 проверенных отзывов */
  format?: "short" | "verified";
  className?: string;
}

export function Rating({ value, count, format = "short", className }: RatingProps) {
  // "0,0 (0 отзывов)" reads like a bad score; a studio without reviews is simply new.
  if (count === 0) {
    return (
      <span className={clsx(styles.rating, styles.none, className)}>
        <Icon name="star" size={15} className={styles.star} />
        <span>Пока нет отзывов</span>
      </span>
    );
  }

  const countText =
    count === undefined
      ? null
      : format === "verified"
        ? ` · ${count} ${pluralize(count, ["проверенный отзыв", "проверенных отзыва", "проверенных отзывов"])}`
        : `  (${count} ${pluralize(count, ["отзыв", "отзыва", "отзывов"])})`;

  return (
    <span className={clsx(styles.rating, className)}>
      <Icon name="star" size={15} className={styles.star} />
      <span>
        {formatRating(value)}
        {countText}
      </span>
    </span>
  );
}
