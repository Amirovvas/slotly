"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, Checkbox, Field, Icon, Input } from "@/components/ui";
import { authErrorMessage } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";
import { registerSchema, type RegisterValues } from "@/schemas/auth";
import { FormAlert } from "./AuthCard";
import { PasswordInput } from "./PasswordInput";
import styles from "./forms.module.scss";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { accountType: "CUSTOMER", acceptTerms: false },
  });

  const onSubmit = async (values: RegisterValues) => {
    setError(null);
    const supabase = createClient();
    const { data, error: authError } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        // Profile hints only. The backend assigns roles itself and never trusts metadata.
        data: { full_name: values.fullName, phone: values.phone, requested_account_type: values.accountType },
      },
    });

    if (authError) {
      setError(authErrorMessage(authError, "Не удалось создать аккаунт. Попробуйте ещё раз."));
      return;
    }
    // Email confirmation is off, so signUp returns a session: go straight in.
    // If confirmation is ever switched back on in Supabase, fall back to the "check your email" page.
    if (!data.session) {
      router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
      return;
    }
    // Owners land on /owner, which shows the "create your studio" onboarding until they have a business.
    router.push(values.accountType === "BUSINESS_OWNER" ? "/owner" : "/account");
    router.refresh();
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <FormAlert tone="error">{error}</FormAlert>}

      <div className={styles.segmented} role="radiogroup" aria-label="Тип аккаунта">
        <label className={styles.segment}>
          <input type="radio" value="CUSTOMER" {...register("accountType")} />
          <Icon name="user" size={20} />
          <span className={styles.segmentTitle}>Я клиент</span>
          <span className={styles.segmentText}>Записываюсь к мастерам</span>
        </label>
        <label className={styles.segment}>
          <input type="radio" value="BUSINESS_OWNER" {...register("accountType")} />
          <Icon name="building" size={20} />
          <span className={styles.segmentTitle}>Я владелец бизнеса</span>
          <span className={styles.segmentText}>Принимаю клиентов</span>
        </label>
      </div>

      <Field label="Имя и фамилия" htmlFor="fullName" error={errors.fullName?.message}>
        <Input id="fullName" autoComplete="name" placeholder="Алексей Морозов" invalid={!!errors.fullName} {...register("fullName")} />
      </Field>
      <div className={styles.row}>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@mail.ru" invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label="Телефон" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" type="tel" autoComplete="tel" placeholder="+996 700 000 000" invalid={!!errors.phone} {...register("phone")} />
        </Field>
      </div>
      <Field label="Пароль" htmlFor="password" hint="Минимум 8 символов и хотя бы одна цифра" error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="new-password" invalid={!!errors.password} {...register("password")} />
      </Field>
      <Field error={errors.acceptTerms?.message}>
        <Checkbox
          className={styles.terms}
          label={
            <>
              Принимаю <Link href="/terms">условия сервиса</Link> и <Link href="/privacy">политику конфиденциальности</Link>
            </>
          }
          {...register("acceptTerms")}
        />
      </Field>
      <Button type="submit" size="xl" fullWidth loading={isSubmitting}>
        Создать аккаунт
      </Button>
    </form>
  );
}
