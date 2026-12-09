"use client";

import { useState } from "react";
import { Button, Card, Field, InlineError, Input, Notice, PageHeader, Textarea } from "@/components/ui";
import { useServices, useSpecialistMutations } from "@/features/businesses/api";
import { ImageUpload } from "@/features/uploads/ImageUpload";
import { WithSpecialist } from "@/features/dashboard/components/SpecialistPage";
import type { Specialist } from "@/types/api-models";
import styles from "../../dashboard.module.scss";

function Profile({ specialist }: { specialist: Specialist }) {
  const services = useServices(specialist.businessId);
  const { updateSpecialist } = useSpecialistMutations(specialist.id);
  const [bio, setBio] = useState(specialist.bio ?? "");
  const own = (services.data ?? []).filter((s) => specialist.serviceIds.includes(s.id));

  return (
    <div className={styles.splitEven}>
      <Card padding="lg">
        <h2 className={styles.cardTitle}>О себе</h2>
        <div className={styles.formGrid}>
          <div className={`${styles.full} ${styles.toolbarGroup}`}>
            <ImageUpload kind="specialist-photo" targetId={specialist.id} currentUrl={specialist.avatarUrl} label="Фото мастера" shape="avatar" name={specialist.fullName} />
          </div>
          <Field label="Имя и фамилия" htmlFor="sp-name">
            <Input id="sp-name" value={specialist.fullName} readOnly />
          </Field>
          <Field label="Должность" htmlFor="sp-position" hint="Меняет владелец студии">
            <Input id="sp-position" value={specialist.position} readOnly />
          </Field>
          <Field label="Описание" htmlFor="sp-bio" className={styles.full}>
            <Textarea id="sp-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Опыт, любимые техники, подход к клиентам" />
          </Field>
        </div>
        <InlineError error={updateSpecialist.error} />
        {updateSpecialist.isSuccess && <Notice tone="success">Профиль сохранён</Notice>}
        <div className={styles.formActions}>
          <Button loading={updateSpecialist.isPending} onClick={() => updateSpecialist.mutate({ bio: bio || null })}>
            Сохранить
          </Button>
        </div>
      </Card>
      <Card padding="lg">
        <h2 className={styles.cardTitle}>Мои услуги</h2>
        <p className={styles.muted}>Услуги назначает владелец студии.</p>
        <ul className={styles.list} style={{ marginTop: 12 }}>
          {own.length === 0 ? (
            <li className={styles.muted}>Услуги пока не назначены.</li>
          ) : (
            own.map((s) => (
              <li key={s.id} className={styles.listItem}>
                <span className={styles.listMain}>{s.name}</span>
              </li>
            ))
          )}
        </ul>

        <h2 className={styles.cardTitle} style={{ marginTop: 32 }}>
          Пароль
        </h2>
        <p className={styles.muted}>Если владелец студии выдал вам временный пароль, замените его на свой.</p>
        <div className={styles.formActions}>
          <Button href="/change-password" variant="secondary" size="md">
            Сменить пароль
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default function SpecialistProfilePage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Мой профиль" description="Так вас видят клиенты на странице студии." />
      <WithSpecialist>{(s) => <Profile specialist={s} />}</WithSpecialist>
    </div>
  );
}
