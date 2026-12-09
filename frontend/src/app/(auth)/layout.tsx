import Link from "next/link";
import { Icon, Logo } from "@/components/ui";
import styles from "./layout.module.scss";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Logo />
        <Link href="/" className={styles.back}>
          <Icon name="chevronLeftSm" size={16} />
          На главную
        </Link>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
