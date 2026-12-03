import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { ForgotPasswordForm } from "@/features/auth/components/PasswordRecoveryForms";

export const metadata: Metadata = { title: "Восстановление пароля" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      icon="lock"
      title="Забыли пароль?"
      description="Укажите email, который вы использовали при регистрации, — мы пришлём ссылку для сброса."
      footer={<Link href="/login">Вернуться ко входу</Link>}
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
