"use client";

import { useState } from "react";
import { Badge, Button, Card, ErrorState, Field, Icon, InlineError, Input, LoadingRows, Modal, Select } from "@/components/ui";
import { useBranchHours, useBranches, useBusinessMutations } from "@/features/businesses/api";
import type { Branch, BusinessDetail } from "@/types/api-models";
import { TIMEZONES } from "./CreateBusinessOnboarding";
import { WeeklyHoursEditor } from "./WeeklyHoursEditor";
import dash from "@/app/dashboard.module.scss";
import styles from "@/app/owner/branches/page.module.scss";
import { DEFAULT_TIMEZONE } from "@/lib/format";

type BranchForm = { name: string; city: string; address: string; phone: string; timezone: string };
const empty: BranchForm = { name: "", city: "", address: "", phone: "", timezone: DEFAULT_TIMEZONE };

export function BranchesManager({ business }: { business: BusinessDetail }) {
  const branches = useBranches(business.id);
  const { createBranch, updateBranch, saveBranchHours } = useBusinessMutations(business.id);
  const [editing, setEditing] = useState<Branch | "new" | null>(null);
  const [form, setForm] = useState<BranchForm>(empty);
  const [hoursFor, setHoursFor] = useState<Branch | null>(null);
  const hours = useBranchHours(hoursFor?.id);

  const open = (b: Branch | "new") => {
    setEditing(b);
    setForm(b === "new" ? empty : { name: b.name, city: b.city, address: b.address, phone: b.phone ?? "", timezone: b.timezone });
  };
  const save = () => {
    const body = { ...form, phone: form.phone || undefined };
    const done = { onSuccess: () => setEditing(null) };
    if (editing === "new") createBranch.mutate(body, done);
    else if (editing) updateBranch.mutate({ id: editing.id, ...body }, done);
  };

  return (
    <>
      <div className={dash.toolbar}>
        <p className={dash.muted}>У каждого филиала свои адрес, часовой пояс и часы работы. Без часов работы запись недоступна.</p>
        <Button size="md" iconLeft="plus" onClick={() => open("new")}>
          Добавить филиал
        </Button>
      </div>

      {branches.isError ? (
        <ErrorState error={branches.error} onRetry={() => branches.refetch()} />
      ) : branches.isPending ? (
        <LoadingRows rows={2} height={200} />
      ) : (
        <div className={dash.cardsGrid}>
          {branches.data.map((b) => (
            <Card key={b.id} padding="lg" className={styles.card}>
              <div className={styles.head}>
                <span className={styles.icon}>
                  <Icon name="building" size={22} />
                </span>
                {b.status === "ACTIVE" ? <Badge tone="success">Открыт</Badge> : <Badge tone="neutral">Закрыт</Badge>}
              </div>
              <h2 className={styles.name}>{b.name}</h2>
              <p className={styles.row}>
                <Icon name="pin" size={16} />
                {b.city}, {b.address}
              </p>
              {b.phone && (
                <p className={styles.row}>
                  <Icon name="phone" size={16} />
                  {b.phone}
                </p>
              )}
              <p className={styles.row}>
                <Icon name="clockSm" size={16} />
                {TIMEZONES.find(([v]) => v === b.timezone)?.[1] ?? b.timezone}
              </p>
              <div className={dash.toolbarGroup} style={{ marginTop: 8 }}>
                <Button variant="secondary" size="sm" iconLeft="clockSm" onClick={() => setHoursFor(b)}>
                  Часы работы
                </Button>
                <Button variant="ghost" size="sm" iconLeft="edit" onClick={() => open(b)}>
                  Изменить
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  loading={updateBranch.isPending && updateBranch.variables?.id === b.id}
                  onClick={() => updateBranch.mutate({ id: b.id, status: b.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" })}
                >
                  {b.status === "ACTIVE" ? "Закрыть" : "Открыть"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Новый филиал" : "Изменить филиал"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Отмена
            </Button>
            <Button loading={createBranch.isPending || updateBranch.isPending} onClick={save}>
              Сохранить
            </Button>
          </>
        }
      >
        <Field label="Название" htmlFor="br-name">
          <Input id="br-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Город" htmlFor="br-city">
          <Input id="br-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </Field>
        <Field label="Адрес" htmlFor="br-address">
          <Input id="br-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </Field>
        <Field label="Телефон" htmlFor="br-phone">
          <Input id="br-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Field label="Часовой пояс" htmlFor="br-tz">
          <Select id="br-tz" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
            {TIMEZONES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <InlineError error={createBranch.error ?? updateBranch.error} />
      </Modal>

      <Modal open={hoursFor !== null} onClose={() => setHoursFor(null)} title={`Часы работы: ${hoursFor?.name ?? ""}`}>
        {hours.isPending ? (
          <LoadingRows rows={3} height={48} />
        ) : hours.data && hoursFor ? (
          <WeeklyHoursEditor
            key={hoursFor.id}
            initial={hours.data}
            saving={saveBranchHours.isPending}
            error={saveBranchHours.error}
            saved={saveBranchHours.isSuccess}
            onSave={(days) => saveBranchHours.mutate({ branchId: hoursFor.id, days })}
          />
        ) : null}
      </Modal>
    </>
  );
}
