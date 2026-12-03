import Link from "next/link";
import { Icon, Logo } from "@/components/ui";
import styles from "./layout.module.scss";

// One quiet column: the form is the only thing on the page.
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
