import type { Metadata } from "next";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { ResetPasswordForm } from "@/features/auth/components/PasswordRecoveryForms";

export const metadata: Metadata = { title: "Новый пароль" };

export default function ResetPasswordPage() {
  return (
    <AuthCard icon="lock" title="Придумайте новый пароль" description="Пароль должен содержать минимум 8 символов и хотя бы одну цифру.">
      <ResetPasswordForm />
    </AuthCard>
  );
}
