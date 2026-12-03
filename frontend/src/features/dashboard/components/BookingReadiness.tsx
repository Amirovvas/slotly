"use client";

import Link from "next/link";
import { useBranchHours, useServices, useSpecialists } from "@/features/businesses/api";
import type { BusinessDetail } from "@/types/api-models";
import styles from "./BookingReadiness.module.scss";

/**
 * Tells the owner, in plain steps, why clients cannot book yet. Renders nothing once
 * the studio is bookable. Display only — the server still computes availability.
 */
export function BookingReadiness({ business }: { business: BusinessDetail }) {
  const branch = business.branches[0];
  const services = useServices(business.id);
  const team = useSpecialists(business.id);
  const hours = useBranchHours(branch?.id);

  if (!services.data || !team.data || !hours.data) return null;

  const active = services.data.filter((s) => s.isActive);
  const working = team.data.filter((s) => s.employmentStatus === "ACTIVE");
  const steps: { text: string; href: string; action: string }[] = [];

  if (!hours.data.some((d) => d.isWorking)) steps.push({ text: "У филиала не указаны часы работы.", href: "/owner/branches", action: "Указать часы" });
  if (active.length === 0) steps.push({ text: "Нет ни одной активной услуги.", href: "/owner/services", action: "Добавить услугу" });
  if (working.length === 0) steps.push({ text: "В команде нет мастеров.", href: "/owner/team", action: "Добавить мастера" });
  else if (!working.some((s) => s.serviceIds.some((id) => active.some((a) => a.id === id)))) {
    steps.push({ text: "Мастерам не назначены услуги — записаться не к кому.", href: "/owner/team", action: "Назначить услуги" });
  }

  if (steps.length === 0) return null;

  return (
    <section className={styles.box} aria-labelledby="readiness-title">
      <h2 id="readiness-title" className={styles.title}>
        Клиенты пока не могут записаться
      </h2>
      <ul className={styles.list}>
        {steps.map((s) => (
          <li key={s.text} className={styles.item}>
            <span>{s.text}</span>
            <Link href={s.href} className={styles.link}>
              {s.action}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
