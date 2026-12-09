import Link from "next/link";
import { LogoMark } from "./LogoMark";
import styles from "./Logo.module.scss";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className={styles.logo} aria-label="Slotly — на главную">
      <span className={styles.mark}>
        <LogoMark />
      </span>
      <span className={styles.wordmark}>
        slot<span className={styles.accent}>ly</span>
      </span>
    </Link>
  );
}
