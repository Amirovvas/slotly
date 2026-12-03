"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui";
import styles from "./SiteHeader.module.scss";

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  // Menu is "open for a given path" → navigating elsewhere closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  return (
    <>
      <button
        type="button"
        className={styles.menuButton}
        aria-label={open ? "Закрыть меню" : "Открыть меню"}
        aria-expanded={open}
        onClick={() => setOpenOn(open ? null : pathname)}
      >
        <Icon name={open ? "close" : "menu"} size={22} />
      </button>
      {open && (
        <nav className={styles.mobileMenu} aria-label="Мобильное меню">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={styles.mobileLink}>
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
