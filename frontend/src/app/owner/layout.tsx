import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/DashboardShell/DashboardShell";

export const metadata: Metadata = { title: { default: "Кабинет бизнеса", template: "%s · Кабинет | Slotly" } };

// UX-only route protection is added in Phase 2 (proxy.ts + role check);
// the backend enforces BUSINESS_OWNER permissions on every request.
export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  return <DashboardShell area="owner">{children}</DashboardShell>;
}
