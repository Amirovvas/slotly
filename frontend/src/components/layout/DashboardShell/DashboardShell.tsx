"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar, ClientOnly, CoverImage, ErrorState, Icon, LoadingRows, Logo, Skeleton } from "@/components/ui";
import { useNotifications } from "@/features/account/api";
import { homeFor, useManagedBusiness, useMe, useSignOut } from "@/features/auth/hooks";
import { selectBusiness } from "@/features/auth/selected-business";
import { useBusiness } from "@/features/businesses/api";
import { CreateBusinessOnboarding } from "@/features/dashboard/components/CreateBusinessOnboarding";
import { NotSpecialist } from "@/features/dashboard/components/NotSpecialist";
import { capitalize } from "@/lib/format";
import { ownerShell, specialistShell, type NavItem } from "./nav";
import styles from "./DashboardShell.module.scss";

const configs = { owner: ownerShell, specialist: specialistShell };

export function DashboardShell({ area, children }: { area: keyof typeof configs; children: ReactNode }) {
  const config = configs[area];
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();
  const signOut = useSignOut();

  const managedBusiness = useManagedBusiness();
  const membership =
    area === "owner" ? managedBusiness.membership : me.data?.memberships.find((m) => m.businessId === me.data?.employees[0]?.businessId);
  const switchable = area === "owner" ? managedBusiness.managed : [];
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const business = useBusiness(membership?.businessId);
  const notifications = useNotifications({}, me.isSignedIn);

  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

  const isActive = (item: NavItem) => (item.href === config.root ? pathname === item.href : pathname.startsWith(item.href));
  const current = [...config.main, ...config.footer].find(isActive);
  const unread = notifications.data?.unread ?? 0;

  const sectionTitle = current?.label ?? (pathname.endsWith("/notifications") ? "Уведомления" : null);
  useEffect(() => {
    if (sectionTitle) document.title = `${sectionTitle} · ${area === "owner" ? "Кабинет" : "Мастер"} | Slotly`;
  }, [sectionTitle, area]);

  const renderItem = (item: NavItem) => (
    <Link
      key={item.href}
      href={item.href}
      className={clsx(styles.navItem, isActive(item) && styles.navActive)}
      aria-current={isActive(item) ? "page" : undefined}
    >
      <Icon name={item.icon} size={20} />
      <span className={styles.navLabel}>{item.label}</span>
    </Link>
  );

  const home = me.data ? homeFor(me.data, me.session) : null;
  const wrongArea = (area === "owner" && !membership && home === "/specialist") || (area === "specialist" && me.data?.employees.length === 0 && home === "/owner");
  useEffect(() => {
    if (wrongArea && home) router.replace(home);
  }, [wrongArea, home, router]);

  let gate: ReactNode = null;
  if (me.isError) gate = <ErrorState error={me.error} onRetry={() => me.refetch()} />;
  else if (me.isResolving || !me.data || wrongArea) gate = <LoadingRows rows={3} height={120} />;
  else if (area === "owner" && !membership) gate = <CreateBusinessOnboarding />;
  else if (area === "specialist" && me.data.employees.length === 0) gate = <NotSpecialist />;

  const content = gate ? (
    <>
      {gate}
      <div hidden>{children}</div>
    </>
  ) : (
    children
  );

  return (
    <div className={styles.shell}>
      <aside className={clsx(styles.sidebar, open && styles.sidebarOpen)} aria-label="Меню кабинета">
        <div className={styles.logo}>
          <Logo href={config.root} />
        </div>

        <div className={styles.switcherWrap}>
        <SwitcherRoot
          className={styles.switcher}
          interactive={switchable.length > 1}
          open={switcherOpen}
          onToggle={() => setSwitcherOpen((v) => !v)}
        >
          <span className={styles.switcherPhoto}>
            <CoverImage src={business.data?.logoUrl ?? business.data?.coverUrl} sizes="80px" />
          </span>
          <span className={styles.switcherText}>
            <span className={styles.switcherName}>{membership?.businessName || (me.data ? "Нет бизнеса" : <Skeleton width={100} height={14} />)}</span>
            <span className={styles.switcherLocation}>
              {business.data?.branches[0] ? `${business.data.branches[0].city}, ${business.data.branches[0].name}` : " "}
            </span>
          </span>
          {switchable.length > 1 && <Icon name="chevronDown" size={16} className={clsx(styles.switcherChevron, switcherOpen && styles.switcherChevronOpen)} />}
        </SwitcherRoot>
        {switcherOpen && switchable.length > 1 && (
          <ul className={styles.switcherMenu} role="listbox" aria-label="Ваши студии">
            {switchable.map((m) => (
              <li key={m.businessId}>
                <button
                  type="button"
                  role="option"
                  aria-selected={m.businessId === membership?.businessId}
                  className={clsx(styles.switcherOption, m.businessId === membership?.businessId && styles.switcherOptionActive)}
                  onClick={() => {
                    selectBusiness(m.businessId);
                    setSwitcherOpen(false);
                  }}
                >
                  <span className={styles.switcherOptionName}>{m.businessName}</span>
                  {m.businessId === membership?.businessId && <Icon name="check" size={14} />}
                </button>
              </li>
            ))}
          </ul>
        )}
        </div>

        <p className={styles.sectionLabel}>{config.workspaceLabel}</p>
        <nav className={styles.nav}>{config.main.map(renderItem)}</nav>

        {area === "owner" && business.data && (
          <Link href={`/businesses/${business.data.slug}`} className={styles.publicLink}>
            <Icon name="external" size={16} />
            Страница записи
          </Link>
        )}

        <nav className={clsx(styles.nav, styles.footerNav)}>{config.footer.map(renderItem)}</nav>

        <div className={styles.account}>
          <Avatar name={me.data?.fullName ?? "?"} src={me.data?.avatarUrl} size={36} />
          <span className={styles.accountText}>
            <span className={styles.accountName}>{me.data?.fullName ?? ""}</span>
            <span className={styles.accountRole}>{membership?.role === "MANAGER" ? "Менеджер" : config.roleLabel}</span>
          </span>
          <button type="button" className={styles.logout} aria-label="Выйти" onClick={signOut}>
            <Icon name="logOut" size={16} />
          </button>
        </div>
      </aside>

      {open && <button type="button" className={styles.backdrop} aria-label="Закрыть меню" onClick={() => setOpen(false)} />}

      <div className={styles.content}>
        <header className={styles.header}>
          <button type="button" className={styles.menuButton} aria-label="Открыть меню" onClick={() => setOpen(true)}>
            <Icon name="menu" size={22} />
          </button>
          <p className={styles.breadcrumbs}>
            <span className={styles.crumbRoot}>{config.workspaceLabel}&nbsp;&nbsp;/</span>
            <span className={styles.crumbCurrent}>{current?.label ?? (pathname.endsWith("/notifications") ? "Уведомления" : "Обзор")}</span>
          </p>
          <div className={styles.headerRight}>
            <span className={styles.today}>
              <Icon name="calendar" size={18} />
              <ClientOnly>
                <Today />
              </ClientOnly>
            </span>
            <span className={styles.separator} aria-hidden="true" />
            <Link href={`${config.root}/notifications`} className={styles.bell} aria-label={unread ? `Уведомления: ${unread} новых` : "Уведомления"}>
              <Icon name="bell" size={22} />
              {unread > 0 && <span className={styles.bellDot} />}
            </Link>
            <Link href={area === "owner" ? "/owner/settings" : "/specialist/profile"} className={styles.me}>
              <Avatar name={me.data?.fullName ?? "?"} src={me.data?.avatarUrl} size={40} />
              <span className={styles.meName}>{me.data?.fullName.split(" ")[0]}</span>
            </Link>
          </div>
        </header>
        <main className={styles.main}>{content}</main>
      </div>
    </div>
  );
}

function Today() {
  return <>{capitalize(new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "short", year: "numeric" }).format(new Date()))}</>;
}

function SwitcherRoot({
  className,
  interactive,
  open,
  onToggle,
  children,
}: {
  className: string;
  interactive: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  if (!interactive) return <div className={className}>{children}</div>;
  return (
    <button type="button" className={className} aria-haspopup="listbox" aria-expanded={open} aria-label="Сменить студию" onClick={onToggle}>
      {children}
    </button>
  );
}
