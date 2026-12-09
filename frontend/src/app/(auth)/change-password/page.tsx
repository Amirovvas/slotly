import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";

export const metadata: Metadata = { title: "Смена пароля" };

export default function ChangePasswordPage() {
  return (
    <AuthCard
      icon="lock"
      title="Смена пароля"
      description="Новый пароль должен содержать минимум 8 символов и хотя бы одну цифру."
      footer={<Link href="/account">Вернуться в кабинет</Link>}
    >
      <ChangePasswordForm />
    </AuthCard>
  );
}
