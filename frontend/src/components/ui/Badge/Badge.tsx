import clsx from "clsx";
import type { ReactNode } from "react";
import styles from "./Badge.module.scss";

export type BadgeTone = "success" | "danger" | "info" | "warning" | "neutral";

interface BadgeProps {
  tone?: BadgeTone;
  variant?: "status" | "inline";
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", variant = "inline", children, className }: BadgeProps) {
  return <span className={clsx(styles.badge, styles[tone], styles[variant], className)}>{children}</span>;
}

export function PhotoLabel({ children, size = "md" }: { children: ReactNode; size?: "sm" | "md" }) {
  return <span className={clsx(styles.photoLabel, styles[`photoLabel_${size}`])}>{children}</span>;
}
