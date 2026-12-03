"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, Field, Input } from "@/components/ui";
import { authErrorMessage } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, type LoginValues } from "@/schemas/auth";
import { FormAlert } from "./AuthCard";
import { PasswordInput } from "./PasswordInput";
import styles from "./forms.module.scss";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    setError(null);
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword(values);

    if (authError) {
      setError(authErrorMessage(authError, "Неверный email или пароль."));
      return;
    }
    // Only same-site relative paths are allowed as redirect targets (no open redirect).
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/account");
    router.refresh();
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" icon="mail" placeholder="you@mail.ru" invalid={!!errors.email} {...register("email")} />
      </Field>
      <Field
        label="Пароль"
        htmlFor="password"
        error={errors.password?.message}
        aside={
          <Link href="/forgot-password" className={styles.asideLink}>
            Забыли пароль?
          </Link>
        }
      >
        <PasswordInput id="password" autoComplete="current-password" icon="lock" placeholder="••••••••" invalid={!!errors.password} {...register("password")} />
      </Field>
      <Button type="submit" size="xl" fullWidth loading={isSubmitting}>
        Войти
      </Button>
    </form>
  );
}
