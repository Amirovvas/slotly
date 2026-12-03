"use client";

import { useState } from "react";
import { Button, Card, EmptyState, ErrorState, InlineError, LoadingRows, Textarea } from "@/components/ui";
import { useReviewMutations } from "@/features/account/api";
import { useReviews } from "@/features/businesses/api";
import { ReviewCard } from "@/features/reviews/components/ReviewCard";
import { formatRating, pluralize } from "@/lib/format";
import type { BusinessDetail } from "@/types/api-models";
import { StatCard, StatGrid } from "./StatCard";

export function ReviewsManager({ business }: { business: BusinessDetail }) {
  const [page, setPage] = useState(1);
  const reviews = useReviews(business.id, page);
  const { reply } = useReviewMutations();
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [text, setText] = useState("");

  const items = reviews.data?.items ?? [];
  const unanswered = items.filter((r) => !r.reply).length;

  return (
    <>
      <StatGrid>
        <StatCard
          label="Средняя оценка"
          value={business.reviewsCount > 0 ? formatRating(business.averageRating) : "—"}
          hint={business.reviewsCount > 0 ? `${business.reviewsCount} ${pluralize(business.reviewsCount, ["отзыв", "отзыва", "отзывов"])} всего` : "Отзывов пока нет"}
          icon="star"
        />
        <StatCard label="На этой странице" value={String(items.length)} hint="Последние отзывы" icon="message" />
        <StatCard label="Без ответа" value={String(unanswered)} hint="Ответьте, клиентам это важно" icon="clock" />
      </StatGrid>
      {reviews.isError ? (
        <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} />
      ) : reviews.isPending ? (
        <LoadingRows rows={3} height={110} />
      ) : items.length === 0 ? (
        <EmptyState icon="message" title="Отзывов пока нет" description="Клиенты смогут оставить отзыв после завершённого визита." />
      ) : (
        <Card padding="lg">
          {items.map((r) => (
            <ReviewCard
              key={r.id}
              review={r}
              actions={
                !r.reply &&
                (replyingTo === r.id ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%" }}>
                    <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Спасибо за отзыв!" aria-label="Ответ на отзыв" />
                    <InlineError error={reply.error} />
                    <div style={{ display: "flex", gap: 8 }}>
                      <Button
                        size="sm"
                        loading={reply.isPending}
                        disabled={!text.trim()}
                        onClick={() => reply.mutate({ id: r.id, reply: text.trim() }, { onSuccess: () => { setReplyingTo(null); setText(""); } })}
                      >
                        Ответить
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setReplyingTo(null)}>
                        Отмена
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button variant="secondary" size="sm" iconLeft="message" onClick={() => setReplyingTo(r.id)}>
                    Ответить
                  </Button>
                ))
              }
            />
          ))}
          {reviews.data && reviews.data.totalPages > 1 && (
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
              <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Назад
              </Button>
              <Button size="sm" variant="secondary" disabled={page >= reviews.data.totalPages} onClick={() => setPage((p) => p + 1)}>
                Дальше
              </Button>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
