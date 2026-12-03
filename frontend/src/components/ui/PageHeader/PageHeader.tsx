import clsx from "clsx";
import type { ReactNode } from "react";
import styles from "./PageHeader.module.scss";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Small line above the title (breadcrumb / back link). */
  eyebrow?: ReactNode;
  actions?: ReactNode;
  size?: "md" | "lg";
  className?: string;
}

/** Page title block: Figma dashboard (30px) and directory (36px) headings. */
export function PageHeader({ title, description, eyebrow, actions, size = "md", className }: PageHeaderProps) {
  return (
    <header className={clsx(styles.header, className)}>
      <div className={styles.text}>
        {eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}
        <h1 className={clsx(styles.title, styles[size])}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}

/** Section heading with optional green link on the right ("Все категории"). */
export function SectionHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={styles.section}>
      <div className={styles.text}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {description && <p className={styles.sectionDescription}>{description}</p>}
      </div>
      {action}
    </div>
  );
}
