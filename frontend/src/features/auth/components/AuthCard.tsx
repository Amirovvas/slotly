import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui";
import styles from "./AuthCard.module.scss";

interface AuthCardProps {
  title: string;
  description?: ReactNode;
  icon?: IconName;
  footer?: ReactNode;
  children?: ReactNode;
}

export function AuthCard({ title, description, icon, footer, children }: AuthCardProps) {
  return (
    <div className={styles.card}>
      {icon && (
        <span className={styles.icon}>
          <Icon name={icon} size={24} />
        </span>
      )}
      <h1 className={styles.title}>{title}</h1>
      {description && <p className={styles.description}>{description}</p>}
      {children && <div className={styles.body}>{children}</div>}
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}

/** Error / success banner shown above auth forms. */
export function FormAlert({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  return (
    <div className={tone === "error" ? styles.alertError : styles.alertSuccess} role={tone === "error" ? "alert" : "status"}>
      <Icon name={tone === "error" ? "alert" : "checkCircle"} size={18} />
      <span>{children}</span>
    </div>
  );
}
