"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Card, Field, InlineError, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { useBusinessMutations, useCategories } from "@/features/businesses/api";
import styles from "@/app/dashboard.module.scss";
import { DEFAULT_TIMEZONE } from "@/lib/format";

export const TIMEZONES = [
  ["Asia/Bishkek", "Бишкек (UTC+6)"],
  ["Asia/Almaty", "Алматы (UTC+5)"],
  ["Asia/Tashkent", "Ташкент (UTC+5)"],
  ["Asia/Dushanbe", "Душанбе (UTC+5)"],
  ["Europe/Moscow", "Москва (UTC+3)"],
  ["Asia/Yekaterinburg", "Екатеринбург (UTC+5)"],
  ["Asia/Novosibirsk", "Новосибирск (UTC+7)"],
] as const;

const schema = z.object({
  name: z.string().trim().min(2, "Введите название"),
  categoryId: z.string().optional(),
  description: z.string().max(2000).optional(),
  branchName: z.string().trim().min(1, "Введите название филиала"),
  city: z.string().trim().min(2, "Введите город"),
  address: z.string().trim().min(3, "Введите адрес"),
  phone: z.string().trim().max(30).optional(),
  timezone: z.string(),
});
type Values = z.infer<typeof schema>;

/** First run for owners: create the business with its first branch (POST /businesses). */
export function CreateBusinessOnboarding() {
  const categories = useCategories();
  const { createBusiness } = useBusinessMutations();
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { timezone: DEFAULT_TIMEZONE, branchName: "Основной филиал" },
  });
  const e = formState.errors;

  const onSubmit = (v: Values) =>
    createBusiness.mutate({
      name: v.name,
      categoryId: v.categoryId || undefined,
      description: v.description || undefined,
      branch: { name: v.branchName, city: v.city, address: v.address, phone: v.phone || undefined, timezone: v.timezone },
    });

  return (
    <div className={styles.page}>
      <PageHeader title="Подключите свою студию" description="Пара минут — и клиенты смогут записываться к вам онлайн. Остальное можно настроить позже." />
      <Card padding="lg">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <h2 className={styles.cardTitle}>О бизнесе</h2>
          <div className={styles.formGrid}>
            <Field label="Название" htmlFor="b-name" error={e.name?.message}>
              <Input id="b-name" placeholder="Maison Studio" invalid={!!e.name} {...register("name")} />
            </Field>
            <Field label="Категория" htmlFor="b-category">
              <Select id="b-category" {...register("categoryId")}>
                <option value="">Не выбрана</option>
                {(categories.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Описание" htmlFor="b-description" className={styles.full}>
              <Textarea id="b-description" rows={3} placeholder="Чем вы отличаетесь, какие услуги делаете лучше всех" {...register("description")} />
            </Field>
          </div>

          <h2 className={styles.cardTitle} style={{ marginTop: 28 }}>
            Первый филиал
          </h2>
          <div className={styles.formGrid}>
            <Field label="Название филиала" htmlFor="b-branch" error={e.branchName?.message}>
              <Input id="b-branch" invalid={!!e.branchName} {...register("branchName")} />
            </Field>
            <Field label="Часовой пояс" htmlFor="b-tz" hint="Все записи будут в этом времени">
              <Select id="b-tz" {...register("timezone")}>
                {TIMEZONES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Город" htmlFor="b-city" error={e.city?.message}>
              <Input id="b-city" placeholder="Бишкек" invalid={!!e.city} {...register("city")} />
            </Field>
            <Field label="Адрес" htmlFor="b-address" error={e.address?.message}>
              <Input id="b-address" placeholder="ул. Киевская, 95" invalid={!!e.address} {...register("address")} />
            </Field>
            <Field label="Телефон" htmlFor="b-phone">
              <Input id="b-phone" type="tel" placeholder="+996 312 000 000" {...register("phone")} />
            </Field>
          </div>

          <InlineError error={createBusiness.error} />
          <div className={styles.formActions}>
            <Button type="submit" loading={createBusiness.isPending}>
              Создать студию
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
