"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Card, CellStack, EmptyState, ErrorState, Field, InlineError, Input, LoadingRows, Modal, Switch, Table, Textarea } from "@/components/ui";
import { useBusinessMutations, useServices } from "@/features/businesses/api";
import { ImageUpload } from "@/features/uploads/ImageUpload";
import { formatDuration, formatMoney } from "@/lib/format";
import type { Service } from "@/types/api-models";
import styles from "@/app/dashboard.module.scss";

const serviceSchema = z.object({
  name: z.string().trim().min(2, "Введите название"),
  category: z.string().trim().max(80).optional(),
  durationMinutes: z.coerce.number<string>().int().min(5, "Минимум 5 минут").max(720, "Максимум 12 часов"),
  price: z.coerce.number<string>().min(0, "Цена не может быть отрицательной"),
  description: z.string().max(1000).optional(),
});

type ServiceForm = z.input<typeof serviceSchema>;
type ServiceValues = z.output<typeof serviceSchema>;

export function ServicesManager({ businessId, currency }: { businessId: string; currency: string }) {
  const services = useServices(businessId);
  const { createService, updateService } = useBusinessMutations(businessId);
  const [editing, setEditing] = useState<Service | "new" | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ServiceForm, unknown, ServiceValues>({
    resolver: zodResolver(serviceSchema),
  });

  const open = (s: Service | "new") => {
    setEditing(s);
    reset(
      s === "new"
        ? { name: "", category: "", durationMinutes: "60", price: "0", description: "" }
        : { name: s.name, category: s.category ?? "", durationMinutes: String(s.durationMinutes), price: String(Number(s.price)), description: s.description ?? "" },
    );
  };

  const onSubmit = (v: ServiceValues) => {
    const body = { ...v, category: v.category || undefined, description: v.description || undefined };
    const done = { onSuccess: () => setEditing(null) };
    if (editing === "new") createService.mutate(body, done);
    else if (editing) updateService.mutate({ id: editing.id, ...body }, done);
  };

  return (
    <>
      <div className={styles.toolbar}>
        <p className={styles.muted}>Длительность определяет свободное время, цену клиент видит при записи.</p>
        <Button size="md" iconLeft="plus" onClick={() => open("new")}>
          Добавить услугу
        </Button>
      </div>
      {services.isError ? (
        <ErrorState error={services.error} onRetry={() => services.refetch()} />
      ) : services.isPending ? (
        <LoadingRows rows={4} height={58} />
      ) : services.data.length === 0 ? (
        <EmptyState icon="scissors" title="Добавьте первую услугу" description="Без услуг клиенты не смогут записаться." action={<Button onClick={() => open("new")}>Добавить услугу</Button>} />
      ) : (
        <Card padding="none">
          <Table>
            <thead>
              <tr>
                <th>Услуга</th>
                <th>Категория</th>
                <th>Длительность</th>
                <th>Цена</th>
                <th>Онлайн-запись</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {services.data.map((s) => (
                <tr key={s.id}>
                  <td>
                    <CellStack primary={s.name} secondary={s.description ?? undefined} />
                  </td>
                  <td>{s.category ?? "—"}</td>
                  <td>{formatDuration(s.durationMinutes)}</td>
                  <td className={styles.money}>{Number(s.price) === 0 ? "Бесплатно" : formatMoney(s.price, currency)}</td>
                  <td>
                    <Switch
                      checked={s.isActive}
                      disabled={updateService.isPending}
                      onChange={() => updateService.mutate({ id: s.id, isActive: !s.isActive })}
                      aria-label={`Онлайн-запись на «${s.name}»`}
                    />
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      <Button variant="ghost" size="sm" iconLeft="edit" onClick={() => open(s)} aria-label={`Изменить «${s.name}»`} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Новая услуга" : "Изменить услугу"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Отмена
            </Button>
            <Button type="submit" form="service-form" loading={createService.isPending || updateService.isPending}>
              Сохранить
            </Button>
          </>
        }
      >
        <form id="service-form" onSubmit={handleSubmit(onSubmit)} className={styles.formGrid} style={{ marginTop: 0 }} noValidate>
          <Field label="Название" htmlFor="sv-name" error={errors.name?.message} className={styles.full}>
            <Input id="sv-name" invalid={!!errors.name} {...register("name")} />
          </Field>
          <Field label="Категория" htmlFor="sv-category" className={styles.full} hint="Например: Стрижка, Окрашивание, Уход">
            <Input id="sv-category" {...register("category")} />
          </Field>
          <Field label="Длительность, мин" htmlFor="sv-duration" error={errors.durationMinutes?.message}>
            <Input id="sv-duration" type="number" min={5} step={5} invalid={!!errors.durationMinutes} {...register("durationMinutes")} />
          </Field>
          <Field label={`Цена, ${currency}`} htmlFor="sv-price" error={errors.price?.message}>
            <Input id="sv-price" type="number" min={0} step={50} invalid={!!errors.price} {...register("price")} />
          </Field>
          {editing && editing !== "new" && (
            <div className={styles.full}>
              <ImageUpload kind="service-image" targetId={editing.id} currentUrl={editing.imageUrl} label="Фото услуги" />
            </div>
          )}
          <Field label="Описание" htmlFor="sv-description" className={styles.full}>
            <Textarea id="sv-description" rows={3} {...register("description")} />
          </Field>
        </form>
        <InlineError error={createService.error ?? updateService.error} />
      </Modal>
    </>
  );
}
