import { SiteFooter } from "@/components/layout/SiteFooter/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader/SiteHeader";
import styles from "../(public)/layout.module.scss";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.shell}>
      <SiteHeader variant="app" />
      <main className={styles.main}>{children}</main>
      <SiteFooter />
    </div>
  );
}
