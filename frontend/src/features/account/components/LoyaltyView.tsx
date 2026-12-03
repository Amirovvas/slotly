"use client";

import { Card, CellStack, EmptyState, ErrorState, LoadingRows, Table } from "@/components/ui";
import { formatDateTimeInZone, pluralize } from "@/lib/format";
import { useLoyaltyBalances, useLoyaltyTransactions } from "../api";
import styles from "@/app/(app)/customer/customer.module.scss";

export function LoyaltyView() {
  const balances = useLoyaltyBalances();
  const transactions = useLoyaltyTransactions();

  if (balances.isError) return <ErrorState error={balances.error} onRetry={() => balances.refetch()} />;
  if (balances.isPending || transactions.isPending) return <LoadingRows rows={3} height={80} />;

  const total = balances.data.reduce((s, b) => s + b.points, 0);

  return (
    <div className={styles.split}>
      <Card padding="none">
        {(transactions.data?.items ?? []).length === 0 ? (
          <EmptyState icon="gift" title="Операций пока нет" description="Баллы начисляются после завершённых визитов в студиях с программой лояльности." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Операция</th>
                <th style={{ textAlign: "right" }}>Баллы</th>
              </tr>
            </thead>
            <tbody>
              {transactions.data!.items.map((t) => (
                <tr key={t.id}>
                  <td>{formatDateTimeInZone(t.createdAt)}</td>
                  <td>
                    <CellStack primary={t.description} secondary={t.business.name} />
                  </td>
                  <td style={{ textAlign: "right" }} className={t.points > 0 ? styles.positive : styles.negative}>
                    {t.points > 0 ? `+${t.points}` : t.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <div className={styles.list}>
        <div className={styles.points}>
          <span className={styles.pointsLabel}>Всего баллов</span>
          <span className={styles.pointsValue}>
            {total} {pluralize(total, ["балл", "балла", "баллов"])}
          </span>
          <span className={styles.pointsHint}>Баллы начисляются за визиты; как их потратить, подскажет студия</span>
        </div>
        {balances.data.map((b) => (
          <Card key={b.businessId} padding="sm">
            <CellStack primary={b.businessName} secondary={`${b.points} ${pluralize(b.points, ["балл", "балла", "баллов"])}`} />
          </Card>
        ))}
      </div>
    </div>
  );
}
