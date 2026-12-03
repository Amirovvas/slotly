"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, CoverImage, Field, Icon, InlineError, Modal, Select, Textarea } from "@/components/ui";
import { useReviewMutations } from "@/features/account/api";
import { appointmentStatusMeta, isActiveStatus } from "@/features/appointments/status";
import { capitalize, formatDayInZone, formatDuration, formatMoney, formatTimeInZone } from "@/lib/format";
import type { Appointment } from "@/types/api-models";
import { useAppointmentMutations } from "../api";
import styles from "./CustomerAppointmentCard.module.scss";

const reasons = { plans: "Изменились планы", ill: "Плохое самочувствие", "other-time": "Хочу другое время", other: "Другое" } as const;

export function CustomerAppointmentCard({ appointment: a }: { appointment: Appointment }) {
  const { cancel } = useAppointmentMutations();
  const review = useReviewMutations();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState<keyof typeof reasons>("plans");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const tz = a.branch.timezone;
  const statusMeta = appointmentStatusMeta[a.status];
  const upcoming = isActiveStatus(a.status) && new Date(a.startAt) > new Date();
  // The server enforces the studio's cancellation window; hide actions it would reject.
  const changeable = upcoming && new Date() <= new Date(a.customerChangeDeadline);
  const deadline = `${formatDayInZone(a.customerChangeDeadline, tz)}, ${formatTimeInZone(a.customerChangeDeadline, tz)}`;

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <CoverImage src={a.business.coverUrl} sizes="160px" />
      </div>
      <div className={styles.body}>
        <div className={styles.top}>
          <div>
            <p className={styles.when}>
              {capitalize(formatDayInZone(a.startAt, tz))}, {formatTimeInZone(a.startAt, tz)}
            </p>
            <h3 className={styles.service}>{a.service.name}</h3>
            <p className={styles.meta}>
              <Link href={`/businesses/${a.business.slug}`}>{a.business.name}</Link>, {a.specialist.fullName}, {formatDuration(a.service.durationMinutes)}
            </p>
            <p className={styles.address}>
              <Icon name="pin" size={15} />
              {a.branch.address}, {a.branch.city}
            </p>
          </div>
          <div className={styles.badges}>
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          </div>
        </div>

        <div className={styles.bottom}>
          <span className={styles.price}>{formatMoney(a.priceAtBooking, a.currency)}</span>
          <div className={styles.actions}>
            {upcoming && !changeable && (
              <p className={styles.locked}>Отменить или перенести можно было до {deadline}. Чтобы что-то изменить, свяжитесь со студией.</p>
            )}
            {changeable && (
              <>
                <Button variant="ghost" size="md" onClick={() => setCancelOpen(true)}>
                  Отменить
                </Button>
                <Button href={`/book/${a.business.slug}?service=${a.service.id}&specialist=${a.specialist.id}&reschedule=${a.id}`} variant="secondary" size="md">
                  Перенести
                </Button>
              </>
            )}
            {a.status === "COMPLETED" && !a.reviewed && (
              <Button variant="secondary" size="md" iconLeft="star" onClick={() => setReviewOpen(true)}>
                Оставить отзыв
              </Button>
            )}
            {!upcoming && (
              <Button href={`/book/${a.business.slug}?service=${a.service.id}`} size="md">
                Записаться снова
              </Button>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Отменить запись?"
        description={`Отменить запись можно до ${deadline}.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>
              Оставить
            </Button>
            <Button
              variant="danger"
              loading={cancel.isPending}
              onClick={() => cancel.mutate({ id: a.id, reason: reasons[reason] }, { onSuccess: () => setCancelOpen(false) })}
            >
              Отменить запись
            </Button>
          </>
        }
      >
        <Field label="Причина" htmlFor={`reason-${a.id}`}>
          <Select id={`reason-${a.id}`} value={reason} onChange={(e) => setReason(e.target.value as keyof typeof reasons)}>
            {Object.entries(reasons).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <InlineError error={cancel.error} />
      </Modal>

      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Как прошёл визит?"
        description={`${a.service.name}, ${a.business.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewOpen(false)}>
              Позже
            </Button>
            <Button
              loading={review.create.isPending}
              onClick={() =>
                review.create.mutate(
                  { appointmentId: a.id, businessId: a.business.id, rating, comment: comment.trim() || undefined },
                  { onSuccess: () => setReviewOpen(false) },
                )
              }
            >
              Опубликовать
            </Button>
          </>
        }
      >
        <div className={styles.ratingPicker} role="radiogroup" aria-label="Оценка">
          {[1, 2, 3, 4, 5].map((value) => (
            <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} из 5`} onClick={() => setRating(value)}>
              <Icon name="star" size={28} className={value <= rating ? styles.starOn : styles.starOff} />
            </button>
          ))}
        </div>
        <Field label="Отзыв" htmlFor={`review-${a.id}`}>
          <Textarea id={`review-${a.id}`} rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Что понравилось? Что можно улучшить?" />
        </Field>
        <InlineError error={review.create.error} />
      </Modal>
    </article>
  );
}
