"use client";

import { useState } from "react";
import { Button, Card, Field, InlineError, Input, Notice, Select, Switch, Textarea } from "@/components/ui";
import { useBusinessMutations, useCategories, useLoyaltyProgram } from "@/features/businesses/api";
import { ImageUpload } from "@/features/uploads/ImageUpload";
import type { BusinessDetail } from "@/types/api-models";
import dash from "@/app/dashboard.module.scss";
import local from "@/app/owner/settings/page.module.scss";

/** Business profile, booking rules and loyalty program. Mount with key={business.id}. */
export function SettingsView({ business }: { business: BusinessDetail }) {
  const categories = useCategories();
  const loyalty = useLoyaltyProgram(business.id);
  const { updateBusiness, saveLoyaltyProgram } = useBusinessMutations(business.id);

  const [profile, setProfile] = useState({
    name: business.name,
    slug: business.slug,
    description: business.description ?? "",
    categoryId: business.categoryId ?? "",
    currency: business.currency,
  });
  const [rules, setRules] = useState({
    cancellationWindowHours: business.cancellationWindowHours,
    bufferMinutes: business.bufferMinutes,
    minLeadMinutes: business.minLeadMinutes,
    bookingHorizonDays: business.bookingHorizonDays,
    slotStepMinutes: business.slotStepMinutes,
    autoConfirm: business.autoConfirm,
  });
  const [program, setProgram] = useState<{ name: string; pointsPerUnit: number; isActive: boolean } | null>(null);
  const currentProgram = program ?? {
    name: loyalty.data?.name ?? "Бонусы за визиты",
    pointsPerUnit: Number(loyalty.data?.pointsPerUnit ?? 5),
    isActive: loyalty.data?.isActive ?? false,
  };

  const num = (key: keyof typeof rules) => (e: React.ChangeEvent<HTMLSelectElement>) => setRules({ ...rules, [key]: Number(e.target.value) });

  return (
    <>
      <Card padding="lg">
        <h2 className={dash.cardTitle}>Профиль бизнеса</h2>
        <div className={dash.formGrid}>
          <Field label="Название" htmlFor="s-name">
            <Input id="s-name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </Field>
          <Field label="Адрес страницы" htmlFor="s-slug" hint={`slotly.app/businesses/${profile.slug}`}>
            <Input id="s-slug" value={profile.slug} onChange={(e) => setProfile({ ...profile, slug: e.target.value.toLowerCase() })} />
          </Field>
          <Field label="Категория" htmlFor="s-category">
            <Select id="s-category" value={profile.categoryId} onChange={(e) => setProfile({ ...profile, categoryId: e.target.value })}>
              <option value="">Не выбрана</option>
              {(categories.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Валюта" htmlFor="s-currency">
            <Select id="s-currency" value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value })}>
              <option value="KGS">Кыргызский сом</option>
              <option value="KZT">Казахстанский тенге, ₸</option>
              <option value="UZS">Узбекский сум</option>
              <option value="RUB">Российский рубль, ₽</option>
            </Select>
          </Field>
          <Field label="Описание" htmlFor="s-description" className={dash.full}>
            <Textarea id="s-description" rows={3} value={profile.description} onChange={(e) => setProfile({ ...profile, description: e.target.value })} />
          </Field>
          <div className={dash.full}>
            <ImageUpload kind="business-cover" targetId={business.id} currentUrl={business.coverUrl} label="Обложка" shape="cover" />
          </div>
          <div className={dash.full}>
            <ImageUpload kind="business-logo" targetId={business.id} currentUrl={business.logoUrl} label="Логотип" />
          </div>
        </div>
      </Card>

      <div className={dash.splitEven}>
        <Card padding="lg">
          <h2 className={dash.cardTitle}>Правила записи</h2>
          <div className={dash.formGrid}>
            <Field label="Бесплатная отмена не позднее" htmlFor="s-cancel">
              <Select id="s-cancel" value={rules.cancellationWindowHours} onChange={num("cancellationWindowHours")}>
                {[2, 12, 24, 48].map((h) => (
                  <option key={h} value={h}>
                    чем за {h} ч
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Буфер между записями" htmlFor="s-buffer">
              <Select id="s-buffer" value={rules.bufferMinutes} onChange={num("bufferMinutes")}>
                {[0, 5, 10, 15, 30].map((m) => (
                  <option key={m} value={m}>
                    {m ? `${m} минут` : "Без буфера"}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Запись не ранее чем за" htmlFor="s-lead">
              <Select id="s-lead" value={rules.minLeadMinutes} onChange={num("minLeadMinutes")}>
                {[[0, "Без ограничений"], [60, "1 час"], [120, "2 часа"], [1440, "1 день"]].map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Горизонт записи" htmlFor="s-horizon">
              <Select id="s-horizon" value={rules.bookingHorizonDays} onChange={num("bookingHorizonDays")}>
                {[30, 60, 90].map((d) => (
                  <option key={d} value={d}>
                    {d} дней
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Шаг сетки времени" htmlFor="s-step">
              <Select id="s-step" value={rules.slotStepMinutes} onChange={num("slotStepMinutes")}>
                {[10, 15, 30, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} минут
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className={local.switches}>
            <Switch checked={rules.autoConfirm} onChange={() => setRules({ ...rules, autoConfirm: !rules.autoConfirm })} label="Подтверждать записи автоматически" />
          </div>
        </Card>

        <Card padding="lg">
          <h2 className={dash.cardTitle}>Программа лояльности</h2>
          <div className={dash.formGrid}>
            <Field label="Название" htmlFor="s-lname" className={dash.full}>
              <Input id="s-lname" value={currentProgram.name} onChange={(e) => setProgram({ ...currentProgram, name: e.target.value })} />
            </Field>
            <Field label="Баллов за каждые 100 единиц" htmlFor="s-points" hint="Баллы начисляются клиенту после завершённого визита">
              <Input
                id="s-points"
                type="number"
                min={0}
                max={100}
                value={currentProgram.pointsPerUnit}
                onChange={(e) => setProgram({ ...currentProgram, pointsPerUnit: Number(e.target.value) })}
              />
            </Field>
          </div>
          <div className={local.switches}>
            <Switch checked={currentProgram.isActive} onChange={() => setProgram({ ...currentProgram, isActive: !currentProgram.isActive })} label="Программа активна" />
          </div>
          <InlineError error={saveLoyaltyProgram.error} />
          {saveLoyaltyProgram.isSuccess && <Notice tone="success">Программа сохранена</Notice>}
          <div className={dash.formActions}>
            <Button variant="secondary" loading={saveLoyaltyProgram.isPending} onClick={() => saveLoyaltyProgram.mutate(currentProgram)}>
              Сохранить программу
            </Button>
          </div>
        </Card>
      </div>

      <InlineError error={updateBusiness.error} />
      {updateBusiness.isSuccess && <Notice tone="success">Настройки сохранены</Notice>}
      <div className={dash.formActions} style={{ borderTop: "none", marginTop: 0, paddingTop: 0 }}>
        <Button
          loading={updateBusiness.isPending}
          onClick={() =>
            updateBusiness.mutate({
              ...profile,
              categoryId: profile.categoryId || null,
              description: profile.description || null,
              ...rules,
            })
          }
        >
          Сохранить настройки
        </Button>
      </div>
    </>
  );
}
