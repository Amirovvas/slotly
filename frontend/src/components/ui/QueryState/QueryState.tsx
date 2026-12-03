"use client";

import clsx from "clsx";
import type { ReactNode } from "react";
import { errorMessage } from "@/lib/api/errors";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import styles from "./QueryState.module.scss";

/** Shimmer placeholder blocks while data loads. */
export function Skeleton({ height = 16, width = "100%", radius = 8, className }: { height?: number; width?: number | string; radius?: number; className?: string }) {
  return <span className={clsx(styles.skeleton, className)} style={{ height, width, borderRadius: radius }} aria-hidden="true" />;
}

export function LoadingRows({ rows = 3, height = 72 }: { rows?: number; height?: number }) {
  return (
    <div className={styles.rows} role="status" aria-label="Загрузка">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={height} radius={12} />
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  return (
    <div className={clsx(styles.error, compact && styles.compact)} role="alert">
      <Icon name="alert" size={20} />
      <span className={styles.errorText}>{errorMessage(error)}</span>
      {onRetry && (
        <Button variant="secondary" size="sm" iconLeft="refresh" onClick={onRetry}>
          Повторить
        </Button>
      )}
    </div>
  );
}

/** Inline banner for mutation errors inside forms/modals. */
export function InlineError({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p className={styles.inline} role="alert">
      {errorMessage(error)}
    </p>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "warning"; children: ReactNode }) {
  return <div className={clsx(styles.notice, styles[tone])}>{children}</div>;
}
