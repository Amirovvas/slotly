import clsx from "clsx";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Button.module.scss";

type Variant = "primary" | "secondary" | "soft" | "ghost" | "danger" | "link";
type Size = "sm" | "md" | "lg" | "xl";

interface CommonProps {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  iconLeft?: IconName;
  iconRight?: IconName;
  className?: string;
  children?: ReactNode;
}

type ButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
    loading?: boolean;
  };

type LinkProps = CommonProps & {
  href: string;
  external?: boolean;
  "aria-label"?: string;
};

export function Button(props: ButtonProps | LinkProps) {
  const {
    variant = "primary",
    size = "lg",
    fullWidth,
    iconLeft,
    iconRight,
    className,
    children,
  } = props;

  const classes = clsx(
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    className,
  );

  const content = (
    <>
      {iconLeft && <Icon name={iconLeft} size={size === "sm" ? 14 : 18} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === "sm" ? 14 : 18} />}
    </>
  );

  if (props.href !== undefined) {
    const { href, external } = props;
    return external ? (
      <a href={href} className={classes} target="_blank" rel="noreferrer" aria-label={props["aria-label"]}>
        {content}
      </a>
    ) : (
      <Link href={href} className={classes} aria-label={props["aria-label"]}>
        {content}
      </Link>
    );
  }

  const {
    variant: _v,
    size: _s,
    fullWidth: _f,
    iconLeft: _il,
    iconRight: _ir,
    className: _c,
    children: _ch,
    loading,
    type = "button",
    disabled,
    ...rest
  } = props;

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {content}
    </button>
  );
}
