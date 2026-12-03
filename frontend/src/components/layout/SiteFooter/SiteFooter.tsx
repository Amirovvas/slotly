import Link from "next/link";
import styles from "./SiteFooter.module.scss";

const links = [
  { href: "/help", label: "Помощь" },
  { href: "/privacy", label: "Конфиденциальность" },
  { href: "/terms", label: "Условия" },
];

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p>© 2026 Slotly. Время для себя.</p>
        <nav className={styles.links} aria-label="Нижнее меню">
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
          <span>Цены в сомах</span>
        </nav>
      </div>
    </footer>
  );
}
