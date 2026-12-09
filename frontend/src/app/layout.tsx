import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { StaffGuard } from "@/features/auth/components/StaffGuard";
import { Providers } from "./providers";
import "@/styles/globals.scss";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Slotly — онлайн-запись к лучшим мастерам",
    template: "%s | Slotly",
  },
  description: "Находите проверенных мастеров красоты и здоровья рядом и записывайтесь онлайн за минуту.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={inter.variable}>
      <body suppressHydrationWarning>
        <Providers>
          {children}
          <Suspense fallback={null}>
            <StaffGuard />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
