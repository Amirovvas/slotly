import Link from "next/link";
import { LogoMark } from "./LogoMark";
import styles from "./Logo.module.scss";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className={styles.logo} aria-label="Slotly — на главную">
      <LogoMark />
      <span className={styles.wordmark}>slotly</span>
    </Link>
  );
}
