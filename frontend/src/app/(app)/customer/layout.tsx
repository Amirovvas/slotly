import { LinkTabs } from "@/components/ui";
import { CustomerGreeting } from "@/features/account/components/CustomerGreeting";
import styles from "./layout.module.scss";

const tabs = [
  { href: "/customer/appointments", label: "Мои записи" },
  { href: "/customer/history", label: "История" },
  { href: "/customer/favorites", label: "Избранное" },
  { href: "/customer/waitlist", label: "Лист ожидания" },
  { href: "/customer/loyalty", label: "Бонусы" },
  { href: "/customer/notifications", label: "Уведомления" },
  { href: "/customer/profile", label: "Профиль" },
];

// Signed-in area: proxy.ts redirects anonymous visitors to /login.
export default function CustomerLayout({ children }: LayoutProps<"/customer">) {
  return (
    <div className={styles.area}>
      <CustomerGreeting />
      <LinkTabs items={tabs} />
      {/* Pages wrap their time-dependent views in <ClientOnly> themselves, so the page segment always renders. */}
      <div className={styles.content}>{children}</div>
    </div>
  );
}
