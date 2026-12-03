import type { IconName } from "@/components/ui";
import styles from "./StatCard.module.scss";

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  /** Kept for API compatibility; the summary strip is text-only on purpose. */
  icon?: IconName;
}

/** One figure inside a summary strip. */
export function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <div className={styles.item}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
      {hint && <dd className={styles.hint}>{hint}</dd>}
    </div>
  );
}

/** A single bordered strip of key figures — not a grid of identical tiles. */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return <dl className={styles.strip}>{children}</dl>;
}
