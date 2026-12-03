import type { ReactNode } from "react";
import { Avatar, Icon } from "@/components/ui";
import type { Review } from "@/types/api-models";
import styles from "./ReviewCard.module.scss";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className={styles.stars} aria-label={`Оценка ${value} из 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star" size={size} className={i < Math.round(value) ? styles.starOn : styles.starOff} />
      ))}
    </span>
  );
}

const dateFmt = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" });

export function ReviewCard({ review, actions }: { review: Review; actions?: ReactNode }) {
  return (
    <article className={styles.review}>
      <header className={styles.head}>
        <Avatar name={review.author.fullName} src={review.author.avatarUrl} size={36} />
        <div className={styles.author}>
          <p className={styles.name}>{review.author.fullName}</p>
          <p className={styles.meta}>
            {review.serviceName}, {review.specialistName}, {dateFmt.format(new Date(review.createdAt))}
          </p>
        </div>
        <Stars value={review.rating} />
      </header>
      {review.comment && <p className={styles.text}>{review.comment}</p>}
      <p className={styles.verified}>
        <Icon name="checkCircle" size={14} />
        Проверенный визит
      </p>
      {review.reply && (
        <div className={styles.reply}>
          <p className={styles.replyTitle}>Ответ студии</p>
          <p>{review.reply}</p>
        </div>
      )}
      {actions && <div className={styles.actions}>{actions}</div>}
    </article>
  );
}
