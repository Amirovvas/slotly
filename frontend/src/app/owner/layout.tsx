import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/DashboardShell/DashboardShell";

export const metadata: Metadata = { title: { default: "Кабинет бизнеса", template: "%s · Кабинет | Slotly" } };

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  return <DashboardShell area="owner">{children}</DashboardShell>;
}
