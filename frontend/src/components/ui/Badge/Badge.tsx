import clsx from "clsx";
import type { ReactNode } from "react";
import styles from "./Badge.module.scss";

export type BadgeTone = "success" | "danger" | "info" | "warning" | "neutral";

interface BadgeProps {
  tone?: BadgeTone;
  /** "status" = 100px wide pill used in tables (Figma), "inline" = hugs content */
  variant?: "status" | "inline";
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", variant = "inline", children, className }: BadgeProps) {
  return <span className={clsx(styles.badge, styles[tone], styles[variant], className)}>{children}</span>;
}

/** White label sitting on top of a photo (e.g. "Свободно сегодня", "ТОП РЕЙТИНГ"). */
export function PhotoLabel({ children, size = "md" }: { children: ReactNode; size?: "sm" | "md" }) {
  return <span className={clsx(styles.photoLabel, styles[`photoLabel_${size}`])}>{children}</span>;
}
