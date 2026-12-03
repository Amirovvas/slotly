"use client";

import { useState } from "react";
import { Avatar, Badge, Button, Card, Checkbox, EmptyState, ErrorState, Field, InlineError, Input, LoadingRows, Modal, Select } from "@/components/ui";
import { useBusinessMutations, useServices, useSpecialistMutations, useSpecialists } from "@/features/businesses/api";
import type { BusinessDetail, Specialist } from "@/types/api-models";
import { TeamAvailability } from "./TeamAvailability";
import dash from "@/app/dashboard.module.scss";
import styles from "@/app/owner/team/page.module.scss";

export function TeamManager({ business }: { business: BusinessDetail }) {
  const team = useSpecialists(business.id);
  const services = useServices(business.id);
  const { createSpecialist } = useBusinessMutations(business.id);
  const [inviteOpen, setInviteOpen] = useState(false);
  const emptyForm = { email: "", fullName: "", branchId: business.branches[0]?.id ?? "", position: "", role: "SPECIALIST" as "SPECIALIST" | "MANAGER", serviceIds: [] as string[] };
  const [form, setForm] = useState(emptyForm);
  // Shown once after a new account was created for the specialist.
  const [credentials, setCredentials] = useState<{ name: string; email: string; password: string } | null>(null);

  const closeInvite = () => {
    setInviteOpen(false);
    createSpecialist.reset();
  };
  const submitInvite = () =>
    createSpecialist.mutate(
      { ...form, fullName: form.fullName.trim() || undefined },
      {
        onSuccess: ({ specialist, temporaryPassword }) => {
          if (temporaryPassword) setCredentials({ name: specialist.fullName, email: form.email.trim().toLowerCase(), password: temporaryPassword });
          setForm(emptyForm);
          closeInvite();
        },
      },
    );
  const [editing, setEditing] = useState<Specialist | null>(null);

  const serviceName = (id: string) => services.data?.find((s) => s.id === id)?.name;
  const branch = business.branches[0];

  return (
    <>
      <div className={dash.toolbar}>
        <p className={dash.muted}>Добавьте мастера по email. Если у него ещё нет аккаунта, Slotly создаст его и покажет временный пароль.</p>
        <Button size="md" iconLeft="plus" onClick={() => setInviteOpen(true)}>
          Добавить мастера
        </Button>
      </div>

      <div className={dash.split}>
        <div className={styles.members}>
          {team.isError ? (
            <ErrorState error={team.error} onRetry={() => team.refetch()} />
          ) : team.isPending ? (
            <LoadingRows rows={2} height={160} />
          ) : team.data.length === 0 ? (
            <EmptyState icon="users" title="В команде пока никого" description="Добавьте мастеров, чтобы клиенты могли к ним записываться." />
          ) : (
            team.data.map((s) => (
              <Card key={s.id} padding="lg" className={styles.member}>
                <div className={styles.head}>
                  <Avatar name={s.fullName} src={s.avatarUrl} size={56} />
                  <div className={styles.info}>
                    <p className={styles.name}>{s.fullName}</p>
                    <p className={styles.role}>
                      {s.position}, {s.branch.name}
                    </p>
                  </div>
                  <Badge tone={s.employmentStatus === "ACTIVE" ? "success" : "neutral"}>{s.employmentStatus === "ACTIVE" ? "Работает" : "Не работает"}</Badge>
                </div>
                <div className={styles.services}>
                  {s.serviceIds.length === 0 ? <span className={dash.muted}>Услуги не назначены</span> : s.serviceIds.map((id) => <span key={id} className={styles.chip}>{serviceName(id)}</span>)}
                </div>
                <div className={styles.actions}>
                  <Button variant="secondary" size="sm" iconLeft="scissors" onClick={() => setEditing(s)}>
                    Услуги
                  </Button>
                  <Button href={`/specialists/${s.id}`} variant="ghost" size="sm" iconLeft="eye">
                    Профиль
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
        {branch && <TeamAvailability businessId={business.id} branchId={branch.id} timezone={branch.timezone} manageHref="/owner/branches" />}
      </div>

      <Modal
        open={inviteOpen}
        onClose={closeInvite}
        title="Добавить мастера"
        description="Если у мастера уже есть аккаунт Slotly, он появится в команде сразу. Если нет — мы создадим аккаунт с временным паролем."
        footer={
          <>
            <Button variant="secondary" onClick={closeInvite}>
              Отмена
            </Button>
            <Button loading={createSpecialist.isPending} onClick={submitInvite}>
              Добавить
            </Button>
          </>
        }
      >
        <Field label="Имя и фамилия" htmlFor="t-name" hint="Нужно, если у мастера ещё нет аккаунта">
          <Input id="t-name" autoComplete="off" placeholder="Анна Смирнова" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        </Field>
        <Field label="Email" htmlFor="t-email">
          <Input id="t-email" type="email" autoComplete="off" placeholder="master@mail.ru" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Должность" htmlFor="t-position">
          <Input id="t-position" placeholder="Стилист" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
        </Field>
        <Field label="Филиал" htmlFor="t-branch">
          <Select id="t-branch" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
            {business.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Доступ" htmlFor="t-role">
          <Select id="t-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as "SPECIALIST" | "MANAGER" })}>
            <option value="SPECIALIST">Мастер — только свой график</option>
            <option value="MANAGER">Менеджер — управление студией</option>
          </Select>
        </Field>
        <fieldset style={{ border: "none", padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          <legend className={dash.muted} style={{ marginBottom: 8 }}>
            Услуги мастера
          </legend>
          {(services.data ?? []).map((s) => (
            <Checkbox
              key={s.id}
              label={s.name}
              checked={form.serviceIds.includes(s.id)}
              onChange={() =>
                setForm({ ...form, serviceIds: form.serviceIds.includes(s.id) ? form.serviceIds.filter((x) => x !== s.id) : [...form.serviceIds, s.id] })
              }
            />
          ))}
        </fieldset>
        <InlineError error={createSpecialist.error} />
      </Modal>

      {credentials && <CredentialsModal {...credentials} onClose={() => setCredentials(null)} />}

      {editing && <SpecialistServicesModal specialist={editing} businessId={business.id} onClose={() => setEditing(null)} />}
    </>
  );
}

function SpecialistServicesModal({ specialist, businessId, onClose }: { specialist: Specialist; businessId: string; onClose: () => void }) {
  const services = useServices(businessId);
  const [selected, setSelected] = useState(specialist.serviceIds);
  const { updateSpecialist } = useSpecialistMutations(specialist.id);

  return (
    <Modal
      open
      onClose={onClose}
      title={`Услуги: ${specialist.fullName}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Отмена
          </Button>
          <Button loading={updateSpecialist.isPending} onClick={() => updateSpecialist.mutate({ serviceIds: selected }, { onSuccess: onClose })}>
            Сохранить
          </Button>
        </>
      }
    >
      {(services.data ?? []).map((s) => (
        <Checkbox
          key={s.id}
          label={s.name}
          checked={selected.includes(s.id)}
          onChange={() => setSelected((list) => (list.includes(s.id) ? list.filter((x) => x !== s.id) : [...list, s.id]))}
        />
      ))}
      <InlineError error={updateSpecialist.error} />
    </Modal>
  );
}


/** One-time view of the login created for a new specialist. The password is not stored or shown again. */
function CredentialsModal({ name, email, password, onClose }: { name: string; email: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = `Вход в Slotly: ${location.origin}/login\nEmail: ${email}\nВременный пароль: ${password}`;

  return (
    <Modal
      open
      onClose={onClose}
      title={`${name} в команде`}
      description="Мы создали мастеру аккаунт. Передайте ему данные для входа — пароль больше не будет показан. После входа мастер сможет сменить пароль в профиле."
      footer={
        <>
          <Button
            variant="secondary"
            iconLeft={copied ? "check" : "clipboard"}
            onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
          >
            {copied ? "Скопировано" : "Скопировать"}
          </Button>
          <Button onClick={onClose}>Готово</Button>
        </>
      }
    >
      <Field label="Email">
        <Input value={email} readOnly />
      </Field>
      <Field label="Временный пароль">
        <Input value={password} readOnly className={styles.password} />
      </Field>
    </Modal>
  );
}
