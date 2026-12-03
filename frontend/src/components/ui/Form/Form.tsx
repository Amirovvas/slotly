import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Form.module.scss";

interface FieldProps {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  /** Right-aligned element in the label row (e.g. "Забыли пароль?") */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, hint, error, aside, className, children }: FieldProps) {
  return (
    <div className={clsx(styles.field, className)}>
      {(label || aside) && (
        <div className={styles.labelRow}>
          {label && (
            <label htmlFor={htmlFor} className={styles.label}>
              {label}
            </label>
          )}
          {aside}
        </div>
      )}
      {children}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className={styles.hint}>{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = ComponentProps<"input"> & { icon?: IconName; invalid?: boolean; suffix?: ReactNode };

export function Input({ icon, invalid, suffix, className, ...props }: InputProps) {
  return (
    <div className={clsx(styles.control, invalid && styles.invalid, className)}>
      {icon && <Icon name={icon} size={18} className={styles.controlIcon} />}
      <input className={styles.input} aria-invalid={invalid || undefined} {...props} />
      {suffix}
    </div>
  );
}

export function Textarea({ invalid, className, ...props }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return (
    <textarea
      className={clsx(styles.textarea, invalid && styles.invalid, className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({ invalid, className, children, ...props }: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <div className={clsx(styles.control, styles.selectWrap, invalid && styles.invalid, className)}>
      <select className={styles.select} aria-invalid={invalid || undefined} {...props}>
        {children}
      </select>
      <Icon name="chevronDown" size={16} className={styles.selectChevron} />
    </div>
  );
}

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & { label: ReactNode; count?: number };

/** Figma checkbox: 18px, brand-green when checked, optional right-aligned count. */
export function Checkbox({ label, count, className, ...props }: CheckboxProps) {
  return (
    <label className={clsx(styles.checkbox, className)}>
      <input type="checkbox" className={styles.checkboxInput} {...props} />
      <span className={styles.checkboxBox} aria-hidden="true">
        <Icon name="check" size={14} />
      </span>
      <span className={styles.checkboxLabel}>{label}</span>
      {count !== undefined && <span className={styles.checkboxCount}>{count}</span>}
    </label>
  );
}

type SwitchProps = Omit<ComponentProps<"input">, "type"> & { label?: ReactNode };

export function Switch({ label, className, ...props }: SwitchProps) {
  return (
    <label className={clsx(styles.switch, className)}>
      <input type="checkbox" role="switch" className={styles.switchInput} {...props} />
      <span className={styles.switchTrack} aria-hidden="true" />
      {label && <span className={styles.switchLabel}>{label}</span>}
    </label>
  );
}
