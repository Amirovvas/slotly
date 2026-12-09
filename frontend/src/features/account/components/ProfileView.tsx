"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Card, ErrorState, Field, InlineError, Input, LoadingRows, Notice } from "@/components/ui";
import { useMe, useSignOut } from "@/features/auth/hooks";
import { ImageUpload } from "@/features/uploads/ImageUpload";
import { phoneRegex } from "@/schemas/booking";
import { useUpdateProfile } from "../api";
import styles from "@/app/(app)/customer/customer.module.scss";

const schema = z.object({
  fullName: z.string().trim().min(2, "Введите имя и фамилию"),
  phone: z.string().trim().regex(phoneRegex, "Введите телефон в формате +996 700 000 000").or(z.literal("")),
});
type Values = z.infer<typeof schema>;

export function ProfileView() {
  const me = useMe();
  const update = useUpdateProfile();
  const signOut = useSignOut();
  const { register, handleSubmit, reset, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { fullName: "", phone: "" } });

  useEffect(() => {
    if (me.data) reset({ fullName: me.data.fullName, phone: me.data.phone ?? "" });
  }, [me.data, reset]);

  if (me.isError) return <ErrorState error={me.error} onRetry={() => me.refetch()} />;
  if (!me.data) return <LoadingRows rows={2} height={160} />;

  return (
    <div className={styles.split}>
      <Card padding="lg">
        <h2 className={styles.cardTitle}>Личные данные</h2>
        <form className={styles.formGrid} onSubmit={handleSubmit((v) => update.mutate({ fullName: v.fullName, phone: v.phone || null }))} noValidate>
          <div className={`${styles.full} ${styles.dangerZone}`}>
            <ImageUpload kind="avatar" currentUrl={me.data.avatarUrl} label="Фото профиля" shape="avatar" name={me.data.fullName} />
          </div>
          <Field label="Имя и фамилия" htmlFor="p-name" error={formState.errors.fullName?.message} className={styles.full}>
            <Input id="p-name" autoComplete="name" invalid={!!formState.errors.fullName} {...register("fullName")} />
          </Field>
          <Field label="Email" htmlFor="p-email" hint="Email меняется через поддержку">
            <Input id="p-email" type="email" value={me.data.email} readOnly />
          </Field>
          <Field label="Телефон" htmlFor="p-phone" error={formState.errors.phone?.message}>
            <Input id="p-phone" type="tel" autoComplete="tel" invalid={!!formState.errors.phone} {...register("phone")} />
          </Field>
          <div className={styles.full}>
            <InlineError error={update.error} />
            {update.isSuccess && !formState.isDirty && <Notice tone="success">Изменения сохранены</Notice>}
          </div>
          <div className={`${styles.full} ${styles.formActions}`} style={{ marginTop: 0 }}>
            <Button type="submit" loading={update.isPending} disabled={!formState.isDirty}>
              Сохранить изменения
            </Button>
          </div>
        </form>
      </Card>

      <Card padding="lg">
        <h2 className={styles.cardTitle}>Безопасность</h2>
        <p className={styles.muted}>Пароль и вход в аккаунт.</p>
        <div className={styles.formActions}>
          <Button href="/change-password" variant="secondary" size="md">
            Сменить пароль
          </Button>
          <Button variant="danger" size="md" iconLeft="logOut" onClick={signOut}>
            Выйти
          </Button>
        </div>
      </Card>
    </div>
  );
}
