"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button, Field } from "@/components/ui";
import { errorMessage } from "@/lib/api/errors";
import { changePasswordSchema, type ChangePasswordValues } from "@/schemas/auth";
import { useChangePassword } from "../hooks";
import { FormAlert } from "./AuthCard";
import { PasswordInput } from "./PasswordInput";
import styles from "./forms.module.scss";

export function ChangePasswordForm() {
  const changePassword = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema) });

  const onSubmit = async ({ currentPassword, password }: ChangePasswordValues) => {
    try {
      await changePassword.mutateAsync({ currentPassword, newPassword: password });
      reset();
    } catch {
      return;
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {changePassword.isError && <FormAlert tone="error">{errorMessage(changePassword.error)}</FormAlert>}
      {changePassword.isSuccess && <FormAlert tone="success">Пароль изменён.</FormAlert>}
      <Field label="Текущий пароль" htmlFor="currentPassword" error={errors.currentPassword?.message}>
        <PasswordInput id="currentPassword" autoComplete="current-password" invalid={!!errors.currentPassword} {...register("currentPassword")} />
      </Field>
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
