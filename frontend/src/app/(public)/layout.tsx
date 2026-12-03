import { SiteFooter } from "@/components/layout/SiteFooter/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader/SiteHeader";
import styles from "./layout.module.scss";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.shell}>
      <SiteHeader variant="marketplace" />
      <main className={styles.main}>{children}</main>
      <SiteFooter />
    </div>
  );
}
