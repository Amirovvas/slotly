"use client";

import clsx from "clsx";
import { useDeferredValue, useState } from "react";
import { Avatar, Badge, Card, CellStack, EmptyState, ErrorState, Icon, Input, LoadingRows, Table } from "@/components/ui";
import { formatDateTimeInZone } from "@/lib/format";
import type { Client } from "@/types/api-models";
import styles from "./ClientsView.module.scss";

interface Props {
  clients: Client[] | undefined;
  isPending: boolean;
  error?: unknown;
  onRetry?: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  /** Specialists don't see spend data — only what they need for the visit. */
}

/** Clients table + detail panel. */
export function ClientsView({ clients, isPending, error, onRetry, query, onQueryChange }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = clients?.find((c) => c.id === selectedId) ?? clients?.[0];

  return (
    <div className={styles.layout}>
      <Card padding="none" className={styles.tableCard}>
        <div className={styles.toolbar}>
          <Input icon="search" placeholder="Имя, телефон или email" value={query} onChange={(e) => onQueryChange(e.target.value)} aria-label="Поиск клиентов" />
        </div>
        {error ? (
          <div style={{ padding: "0 20px 20px" }}>
            <ErrorState compact error={error} onRetry={onRetry} />
          </div>
        ) : isPending ? (
          <div style={{ padding: "0 20px 20px" }}>
            <LoadingRows rows={4} height={44} />
          </div>
        ) : !clients || clients.length === 0 ? (
          <EmptyState icon="users" title="Клиентов пока нет" description="Клиенты появятся после первых записей." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Клиент</th>
                <th>Визиты</th>
                <th>Последняя запись</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id} className={clsx(styles.row, c.id === selected?.id && styles.selected)} onClick={() => setSelectedId(c.id)}>
                  <td>
                    <div className={styles.client}>
                      <Avatar name={c.fullName} src={c.avatarUrl} size={32} />
                      <CellStack primary={c.fullName} secondary={c.phone ?? c.email} />
                      {c.visits === 0 && <Badge tone="success">Новый</Badge>}
                    </div>
                  </td>
                  <td>{c.visits}</td>
                  <td>{c.lastVisitAt ? formatDateTimeInZone(c.lastVisitAt) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {selected && (
        <Card padding="lg" className={styles.detail}>
          <div className={styles.detailHead}>
            <Avatar name={selected.fullName} src={selected.avatarUrl} size={56} />
            <div>
              <p className={styles.detailName}>{selected.fullName}</p>
              <p className={styles.detailSub}>{selected.visits === 0 ? "Ещё не был на визите" : `Визитов: ${selected.visits}`}</p>
            </div>
          </div>
          <dl className={styles.facts}>
            <div>
              <dt>
                <Icon name="phone" size={16} /> Телефон
              </dt>
              <dd>{selected.phone ?? "—"}</dd>
            </div>
            <div>
              <dt>
                <Icon name="mail" size={16} /> Email
              </dt>
              <dd>{selected.email}</dd>
            </div>
            <div>
              <dt>
                <Icon name="calendar" size={16} /> Всего записей
              </dt>
              <dd>{selected.bookings}</dd>
            </div>
          </dl>
        </Card>
      )}
    </div>
  );
}

/** Debounced search value helper for client lists. */
export function useSearchState() {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  return { query, setQuery, deferred };
}
