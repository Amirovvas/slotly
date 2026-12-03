import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/DashboardShell/DashboardShell";

export const metadata: Metadata = { title: { default: "Кабинет мастера", template: "%s · Мастер | Slotly" } };

export default function SpecialistLayout({ children }: LayoutProps<"/specialist">) {
  return <DashboardShell area="specialist">{children}</DashboardShell>;
}
