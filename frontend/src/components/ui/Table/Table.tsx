import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import styles from "./Table.module.scss";

export function Table({ className, children, ...props }: ComponentProps<"table">) {
  return (
    <div className={styles.wrap}>
      <table className={clsx(styles.table, className)} {...props}>
        {children}
      </table>
    </div>
  );
}

export function CellStack({ primary, secondary, strong = true }: { primary: ReactNode; secondary?: ReactNode; strong?: boolean }) {
  return (
    <div className={styles.stack}>
      <span className={clsx(styles.primary, strong && styles.strong)}>{primary}</span>
      {secondary && <span className={styles.secondary}>{secondary}</span>}
    </div>
  );
}
