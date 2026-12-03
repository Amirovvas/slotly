"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, Field, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordValues,
  type ResetPasswordValues,
} from "@/schemas/auth";
import { FormAlert } from "./AuthCard";
import { PasswordInput } from "./PasswordInput";
import styles from "./forms.module.scss";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async ({ email }: ForgotPasswordValues) => {
    const supabase = createClient();
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    // Same message whether or not the email exists — don't leak account existence.
    setSent(true);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {sent && <FormAlert tone="success">Если аккаунт существует, мы отправили письмо со ссылкой для сброса пароля.</FormAlert>}
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" icon="mail" placeholder="you@mail.ru" invalid={!!errors.email} {...register("email")} />
      </Field>
      <Button type="submit" size="xl" fullWidth loading={isSubmitting}>
        Отправить ссылку
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = async ({ password }: ResetPasswordValues) => {
    setError(null);
    const supabase = createClient();
    const { error: authError } = await supabase.auth.updateUser({ password });
    if (authError) {
      setError("Ссылка устарела или недействительна. Запросите новую.");
      return;
    }
    router.push("/login?reset=1");
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Field label="Новый пароль" htmlFor="password" error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="new-password" placeholder="Минимум 8 символов" invalid={!!errors.password} {...register("password")} />
      </Field>
      <Field label="Повторите пароль" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
        <PasswordInput id="confirmPassword" autoComplete="new-password" placeholder="••••••••" invalid={!!errors.confirmPassword} {...register("confirmPassword")} />
      </Field>
      <Button type="submit" size="xl" fullWidth loading={isSubmitting}>
        Сохранить пароль
      </Button>
    </form>
  );
}
