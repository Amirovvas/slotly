"use client";

import { Badge, Button, Card, CellStack, EmptyState, ErrorState, InlineError, LoadingRows, Table, type BadgeTone } from "@/components/ui";
import { formatDateTimeInZone, minuteToTime } from "@/lib/format";
import type { WaitlistEntry } from "@/types/api-models";
import { useWaitlist, useWaitlistMutations } from "../api";

const statusMeta: Record<WaitlistEntry["status"], { label: string; tone: BadgeTone }> = {
  WAITING: { label: "Ожидание", tone: "info" },
  OFFERED: { label: "Есть предложение", tone: "warning" },
  BOOKED: { label: "Записан", tone: "success" },
  EXPIRED: { label: "Истекло", tone: "neutral" },
  CANCELLED: { label: "Отменено", tone: "neutral" },
};

const dayFmt = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" });

/** Customer (no businessId) or staff (with businessId) waitlist. */
export function WaitlistView({ businessId }: { businessId?: string }) {
  const staff = !!businessId;
  const query = useWaitlist(businessId);
  const { accept, leave } = useWaitlistMutations();

  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (query.isPending) return <LoadingRows rows={3} height={58} />;
  if (query.data.length === 0) {
    return (
      <EmptyState
        icon="clipboard"
        title="Лист ожидания пуст"
        description={staff ? "Клиенты попадают сюда, когда на нужный день нет свободного времени." : "Если на нужный день нет времени, на странице записи можно встать в очередь."}
        action={staff ? undefined : <Button href="/search">Найти мастера</Button>}
      />
    );
  }

  return (
    <Card padding="none">
      <InlineError error={accept.error ?? leave.error} />
      <Table>
        <thead>
          <tr>
            {staff && <th>Клиент</th>}
            <th>Услуга</th>
            <th>Желаемое время</th>
            <th>Статус</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {query.data.map((w) => (
            <tr key={w.id}>
              {staff && (
                <td>
                  <CellStack primary={w.customer.fullName} />
                </td>
              )}
              <td>
                <CellStack strong={false} primary={w.service.name} secondary={`${w.business.name}, ${w.specialist?.user.fullName ?? "любой мастер"}`} />
              </td>
              <td>
                {dayFmt.format(new Date(`${w.preferredDate}T00:00:00`))}, {minuteToTime(w.preferredTimeStart)}–{minuteToTime(w.preferredTimeEnd)}
                {w.status === "OFFERED" && w.offeredStartAt && (
                  <CellStack strong={false} primary="" secondary={`Предложено: ${formatDateTimeInZone(w.offeredStartAt, w.branch.timezone)}`} />
                )}
              </td>
              <td>
                <Badge tone={statusMeta[w.status].tone}>{statusMeta[w.status].label}</Badge>
              </td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                {!staff && w.status === "OFFERED" && (
                  <Button size="sm" loading={accept.isPending} onClick={() => accept.mutate(w.id)}>
                    Принять
                  </Button>
                )}
                {!staff && (
                  <Button size="sm" variant="ghost" loading={leave.isPending && leave.variables === w.id} onClick={() => leave.mutate(w.id)}>
                    Покинуть
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
