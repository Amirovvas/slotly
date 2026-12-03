"use client";

import { useState } from "react";
import { Avatar, Button, Card, EmptyState, Icon, Skeleton } from "@/components/ui";
import { useAvailability, useSpecialists } from "@/features/businesses/api";
import { tomorrowIn } from "@/lib/dates";
import { capitalize } from "@/lib/format";
import styles from "./TeamAvailability.module.scss";

interface Props {
  businessId: string;
  branchId: string;
  timezone: string;
  manageHref: string;
}

/** Figma "Team availability" card — live free slots of a specialist for tomorrow. */
export function TeamAvailability({ businessId, branchId, timezone, manageHref }: Props) {
  const team = useSpecialists(businessId, { branchId });
  const [specialistId, setSpecialistId] = useState<string>("");
  const specialist = team.data?.find((s) => s.id === specialistId) ?? team.data?.[0];
  const day = tomorrowIn(timezone);
  const availability = useAvailability({ branchId, serviceId: specialist?.serviceIds[0], specialistId: specialist?.id, date: day });
  const slots = availability.data?.specialists[0]?.slots ?? [];

  const dayLabel = capitalize(new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${day}T00:00:00`)));

  return (
    <Card padding="none" className={styles.card}>
      <h2 className={styles.title}>Доступность команды</h2>
      <p className={styles.subtitle}>Свободные окна на завтра.</p>

      {team.isPending ? (
        <Skeleton height={56} />
      ) : !specialist ? (
        <EmptyState icon="users" title="В команде пока никого" action={<Button href="/owner/team" size="sm">Добавить мастера</Button>} />
      ) : (
        <>
          <label className={styles.picker}>
            <Avatar name={specialist.fullName} src={specialist.avatarUrl} size={36} />
            <span className={styles.pickerText}>
              <span className={styles.pickerName}>{specialist.fullName}</span>
              <span className={styles.pickerRole}>{specialist.position}</span>
            </span>
            <Icon name="chevronDown" size={18} className={styles.pickerChevron} />
            <select value={specialist.id} onChange={(e) => setSpecialistId(e.target.value)} className={styles.pickerSelect} aria-label="Мастер">
              {team.data!.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </select>
          </label>

          <p className={styles.day}>{dayLabel}</p>
          <p className={styles.hours}>Время филиала ({timezone})</p>

          {specialist.serviceIds.length === 0 ? (
            <p className={styles.hours}>Мастеру не назначены услуги.</p>
          ) : availability.isPending ? (
            <div className={styles.slots}>
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} height={54} />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <p className={styles.hours}>Свободных окон нет — проверьте рабочие часы.</p>
          ) : (
            <ul className={styles.slots}>
              {slots.slice(0, 8).map((slot) => (
                <li key={slot.startAt} className={`${styles.slot} ${styles.AVAILABLE}`}>
                  <span className={styles.slotTime}>{slot.time}</span>
                  <span className={styles.slotState}>Свободно</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Button href={manageHref} variant="secondary" size="md" fullWidth className={styles.manage}>
        Управлять доступностью
      </Button>
    </Card>
  );
}
