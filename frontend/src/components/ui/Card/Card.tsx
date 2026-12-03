import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import styles from "./Card.module.scss";

type CardProps = ComponentProps<"div"> & { padding?: "none" | "sm" | "md" | "lg"; radius?: "md" | "lg" };

export function Card({ padding = "md", radius = "lg", className, ...props }: CardProps) {
  return <div className={clsx(styles.card, styles[`p_${padding}`], styles[`r_${radius}`], className)} {...props} />;
}

interface CardHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, actions, className }: CardHeaderProps) {
  return (
    <div className={clsx(styles.header, className)}>
      <div className={styles.headerText}>
        <h2 className={styles.title}>{title}</h2>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
