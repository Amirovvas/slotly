import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui";
import { HeaderSearch } from "./HeaderSearch";
import { HeaderAuthActions } from "./HeaderAuthActions";
import { MobileMenu } from "./MobileMenu";
import styles from "./SiteHeader.module.scss";

interface SiteHeaderProps {
  /** "marketplace" = search bar + auth buttons (Figma 01/02), "app" = signed-in customer nav (Figma 03) */
  variant?: "marketplace" | "app";
}

const appLinks = [
  { href: "/search", label: "Каталог" },
  { href: "/customer/appointments", label: "Мои записи" },
];

const marketplaceMenu = [
  { href: "/search", label: "Каталог" },
  { href: "/for-business", label: "Для бизнеса" },
  { href: "/login", label: "Войти" },
  { href: "/register", label: "Регистрация" },
];

const appMenu = [
  ...appLinks,
  { href: "/customer/favorites", label: "Избранное" },
  { href: "/customer/notifications", label: "Уведомления" },
  { href: "/customer/profile", label: "Мой аккаунт" },
  { href: "/help", label: "Помощь" },
];

export function SiteHeader({ variant = "marketplace" }: SiteHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo />
        </div>

        {variant === "marketplace" ? (
          <>
            <Suspense fallback={<div className={styles.searchSpacer} />}>
              <HeaderSearch className={styles.search} />
            </Suspense>
            <nav className={styles.actions} aria-label="Аккаунт">
              <Link href="/for-business" className={styles.textLink}>
                Для бизнеса
              </Link>
              <HeaderAuthActions variant="marketplace" />
            </nav>
          </>
        ) : (
          <>
            <nav className={styles.appNav} aria-label="Основная навигация">
              {appLinks.map((link) => (
                <Link key={link.href} href={link.href} className={styles.textLink}>
                  {link.label}
                </Link>
              ))}
            </nav>
            <nav className={styles.actions} aria-label="Аккаунт">
              <Link href="/help" className={styles.textLink}>
                Помощь
              </Link>
              <HeaderAuthActions variant="app" />
            </nav>
          </>
        )}

        {/* usePathname() is request data on dynamic routes → keep it inside Suspense. */}
        <Suspense fallback={null}>
          <MobileMenu links={variant === "marketplace" ? marketplaceMenu : appMenu} />
        </Suspense>
      </div>

      {variant === "marketplace" && (
        <Suspense fallback={null}>
          <HeaderSearch wrapperClassName={styles.mobileSearch} />
        </Suspense>
      )}
    </header>
  );
}
