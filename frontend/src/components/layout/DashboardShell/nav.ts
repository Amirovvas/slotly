import type { IconName } from "@/components/ui";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
}

export interface ShellConfig {
  /** Root path, e.g. "/owner" — used for breadcrumbs and the "Обзор" item */
  root: string;
  workspaceLabel: string;
  roleLabel: string;
  main: NavItem[];
  footer: NavItem[];
}

export const ownerShell: ShellConfig = {
  root: "/owner",
  workspaceLabel: "Кабинет",
  roleLabel: "Владелец бизнеса",
  main: [
    { href: "/owner", label: "Обзор", icon: "grid" },
    { href: "/owner/appointments", label: "Записи", icon: "calendar" },
    { href: "/owner/calendar", label: "Календарь", icon: "clock" },
    { href: "/owner/clients", label: "Клиенты", icon: "users" },
    { href: "/owner/services", label: "Услуги", icon: "scissors" },
    { href: "/owner/team", label: "Команда", icon: "user" },
    { href: "/owner/branches", label: "Филиалы", icon: "building" },
    { href: "/owner/reviews", label: "Отзывы", icon: "message" },
    { href: "/owner/waitlist", label: "Лист ожидания", icon: "clipboard" },
    { href: "/owner/reports", label: "Аналитика", icon: "chart" },
  ],
  footer: [
    { href: "/owner/settings", label: "Настройки", icon: "settings" },
    { href: "/help", label: "Помощь и поддержка", icon: "help" },
  ],
};

export const specialistShell: ShellConfig = {
  root: "/specialist",
  workspaceLabel: "Мой график",
  roleLabel: "Мастер",
  main: [
    { href: "/specialist", label: "Обзор", icon: "grid" },
    { href: "/specialist/calendar", label: "Календарь", icon: "clock" },
    { href: "/specialist/appointments", label: "Записи", icon: "calendar" },
    { href: "/specialist/clients", label: "Клиенты", icon: "users" },
    { href: "/specialist/working-hours", label: "Рабочие часы", icon: "clockSm" },
    { href: "/specialist/breaks", label: "Перерывы", icon: "coffee" },
    { href: "/specialist/days-off", label: "Выходные", icon: "sun" },
  ],
  footer: [
    { href: "/specialist/profile", label: "Профиль", icon: "user" },
    { href: "/help", label: "Помощь и поддержка", icon: "help" },
  ],
};
