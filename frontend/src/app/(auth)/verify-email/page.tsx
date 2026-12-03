import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui";
import { AuthCard } from "@/features/auth/components/AuthCard";

export const metadata: Metadata = { title: "Подтвердите email" };

export default function VerifyEmailPage() {
  return (
    <AuthCard
      icon="mail"
      title="Проверьте почту"
      description="Мы отправили письмо со ссылкой для подтверждения. Перейдите по ней, чтобы активировать аккаунт. Если письма нет — загляните в «Спам»."
      footer={
        <>
          Указали неверный адрес? <Link href="/register">Зарегистрироваться заново</Link>
        </>
      }
    >
      <Button href="/login" size="xl" fullWidth>
        Перейти ко входу
      </Button>
    </AuthCard>
  );
}
