"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import clsx from "clsx";
import { addDays, format, isSameDay, startOfWeek } from "date-fns";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Avatar,
  Button,
  CoverImage,
  EmptyState,
  ErrorState,
  Field,
  Icon,
  InlineError,
  Input,
  LoadingRows,
  Rating,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { useUpdateProfile, useWaitlistMutations } from "@/features/account/api";
import { useAppointmentMutations } from "@/features/appointments/api";
import { useMe } from "@/features/auth/hooks";
import { useAvailability, useBusiness, useServices, useSpecialists } from "@/features/businesses/api";
import { isStatus } from "@/lib/api/errors";
import { shiftDay } from "@/lib/dates";
import { capitalize, DEFAULT_TIMEZONE, formatDuration, formatMoneyExact, formatMonthYear, formatWeekdayShort, todayInZone } from "@/lib/format";
import { bookingDetailsSchema, type BookingDetailsValues } from "@/schemas/booking";
import type { Appointment } from "@/types/api-models";
import { BookingProgress } from "./BookingProgress";
import styles from "./BookingFlow.module.scss";

const ANY = "";
const toDate = (day: string) => new Date(`${day}T00:00:00`);
const toDay = (date: Date) => format(date, "yyyy-MM-dd");

interface SelectedSlot {
  startAt: string;
  time: string;
  endTime: string;
  specialistId: string;
}

export function BookingFlow({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const rescheduleId = searchParams.get("reschedule");

  const me = useMe();
  const business = useBusiness(slug);
  const b = business.data;
  const services = useServices(b?.id);

  const [branchId, setBranchId] = useState<string>("");
  const branch = b?.branches.find((x) => x.id === branchId) ?? b?.branches[0];
  const timezone = branch?.timezone ?? DEFAULT_TIMEZONE;

  const [serviceId, setServiceId] = useState(searchParams.get("service") ?? "");
  const activeServices = services.data ?? [];
  const service = activeServices.find((s) => s.id === serviceId) ?? activeServices[0];

  const specialists = useSpecialists(b?.id, { branchId: branch?.id, serviceId: service?.id });
  const [specialistId, setSpecialistId] = useState(searchParams.get("specialist") ?? ANY);

  const initialStart = searchParams.get("startAt");
  const [day, setDay] = useState<string>(() =>
    initialStart ? new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date(initialStart)) : "",
  );
  const effectiveDay = day || shiftDay(todayInZone(timezone), 1);
  const [weekStart, setWeekStart] = useState<Date | null>(null);
  const week = useMemo(() => {
    const start = weekStart ?? startOfWeek(toDate(effectiveDay), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [weekStart, effectiveDay]);

  const availability = useAvailability({ branchId: branch?.id, serviceId: service?.id, specialistId: specialistId || undefined, date: effectiveDay });
  const slots = useMemo(() => {
    const all = (availability.data?.specialists ?? []).flatMap((s) => s.slots.map((slot) => ({ ...slot, specialistId: s.specialistId })));
    // "Любой мастер": one button per time, first available specialist.
    return all.sort((a, z) => a.startAt.localeCompare(z.startAt)).filter((s, i, arr) => arr.findIndex((x) => x.startAt === s.startAt) === i);
  }, [availability.data]);

  const [picked, setSelected] = useState<SelectedSlot | null | undefined>(undefined);
  // Until the user picks, preselect the slot passed from the catalog card (derived, no effect).
  const selected = picked === undefined ? (slots.find((s) => s.startAt === initialStart) ?? null) : picked;

  const chosenSpecialist = specialists.data?.find((s) => s.id === (selected?.specialistId ?? specialistId));

  const { create, reschedule } = useAppointmentMutations();
  const updateProfile = useUpdateProfile();
  const waitlist = useWaitlistMutations();
  const [done, setDone] = useState<{ appointment: Appointment } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BookingDetailsValues>({
    resolver: zodResolver(bookingDetailsSchema),
    defaultValues: { phone: "", comment: "" },
  });
  useEffect(() => {
    if (me.data?.phone) reset((v) => ({ ...v, phone: me.data!.phone! }));
  }, [me.data, reset]);

  const price = Number(service?.price ?? 0);

  const loginHref = `/login?next=${encodeURIComponent(`${pathname}?${searchParams}`)}`;

  const changeDay = (d: Date) => {
    setDay(toDay(d));
    setSelected(null);
  };

  const onSubmit = async (values: BookingDetailsValues) => {
    if (!selected || !branch || !service) return;

    if (rescheduleId) {
      const appointment = await reschedule.mutateAsync({ id: rescheduleId, startAt: selected.startAt, specialistId: selected.specialistId });
      setDone({ appointment });
      return;
    }

    if (values.phone !== me.data?.phone) await updateProfile.mutateAsync({ phone: values.phone });
    const appointment = await create.mutateAsync({
      branchId: branch.id,
      serviceId: service.id,
      specialistId: selected.specialistId,
      startAt: selected.startAt,
      notes: values.comment || undefined,
    });

    setDone({ appointment });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const mutationError = create.error ?? reschedule.error ?? updateProfile.error;

  if (business.isError) {
    return isStatus(business.error, 404) ? (
      <EmptyState icon="search" title="Студия не найдена" action={<Button href="/search">В каталог</Button>} />
    ) : (
      <ErrorState error={business.error} onRetry={() => business.refetch()} />
    );
  }
  if (business.isPending || !b) return <LoadingRows rows={3} height={180} />;
  if (services.isError) return <ErrorState error={services.error} onRetry={() => services.refetch()} />;
  if (services.isPending) return <LoadingRows rows={3} height={180} />;
  // Nothing to book yet: say so instead of rendering empty pickers.
  if (activeServices.length === 0 && !done) {
    return (
      <EmptyState
        icon="scissors"
        title="Онлайн-запись пока недоступна"
        description={`${b.name} ещё не добавила услуги. Загляните позже или выберите другую студию.`}
        action={
          <div className={styles.emptyActions}>
            <Button href={`/businesses/${b.slug}`} variant="secondary">
              О студии
            </Button>
            <Button href="/search">В каталог</Button>
          </div>
        }
      />
    );
  }

  const confirmed = done !== null;

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div>
          <Link href={`/businesses/${b.slug}`} className={styles.back}>
            <Icon name="chevronLeftSm" size={16} />
            Назад в {b.name}
          </Link>
          <h1 className={styles.title}>
            {confirmed ? "Вы записаны" : rescheduleId ? "Перенос записи" : `Запись в ${b.name}`}
          </h1>
        </div>
        <BookingProgress current={confirmed ? 3 : 2} />
      </div>

      <div className={styles.layout}>
        {done ? (
          <section className={clsx(styles.panel, styles.success)}>
            <span className={styles.successIcon}>
              <Icon name="checkCircle" size={28} />
            </span>
            <h2 className={styles.successTitle}>{rescheduleId ? "Запись перенесена" : done.appointment.status === "CONFIRMED" ? "Запись подтверждена" : "Запись создана"}</h2>
            <p className={styles.successText}>
              {selected?.time}, {done.appointment.service.name} у мастера {done.appointment.specialist.fullName}.{" "}
              {done.appointment.status === "PENDING" ? "Студия подтвердит запись, мы пришлём уведомление." : "Напомним о визите за день."}
            </p>
            <div className={styles.successActions}>
              <Button href="/customer/appointments">Мои записи</Button>
              <Button href="/" variant="secondary">
                На главную
              </Button>
            </div>
          </section>
        ) : (
          <form id="booking-form" className={styles.panel} onSubmit={handleSubmit((values) =>
            // Errors are shown inline from the mutation state; just keep them from going unhandled.
            onSubmit(values).catch(() => undefined),
          )} noValidate>
            {/* 01 — date & time */}
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionNo}>01</span>Выберите дату и время
              </h2>

              <div className={styles.pickers}>
                {b.branches.length > 1 && (
                  <Field label="Филиал" htmlFor="branch">
                    <Select id="branch" value={branch?.id} onChange={(e) => { setBranchId(e.target.value); setSelected(null); }} disabled={!!rescheduleId}>
                      {b.branches.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}, {x.address}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}
                <Field label="Услуга" htmlFor="service">
                  <Select
                    id="service"
                    value={service?.id ?? ""}
                    disabled={!!rescheduleId || services.isPending}
                    onChange={(e) => {
                      setServiceId(e.target.value);
                      setSpecialistId(ANY);
                      setSelected(null);
                    }}
                  >
                    {activeServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}, {formatDuration(s.durationMinutes)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Мастер" htmlFor="specialist">
                  <Select
                    id="specialist"
                    value={specialistId}
                    onChange={(e) => {
                      setSpecialistId(e.target.value);
                      setSelected(null);
                    }}
                  >
                    <option value={ANY}>Любой мастер</option>
                    {(specialists.data ?? []).map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.fullName}, {sp.position}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className={styles.monthRow}>
                <span className={styles.month}>{capitalize(formatMonthYear(toDate(effectiveDay)))}</span>
                <span className={styles.tz}>Время указано по часовому поясу филиала ({timezone})</span>
                <div className={styles.weekNav}>
                  <button type="button" aria-label="Предыдущая неделя" onClick={() => setWeekStart(addDays(week[0]!, -7))}>
                    <Icon name="chevronLeft" size={18} />
                  </button>
                  <button type="button" aria-label="Следующая неделя" onClick={() => setWeekStart(addDays(week[0]!, 7))}>
                    <Icon name="chevronRight" size={18} />
                  </button>
                </div>
              </div>

              <div className={styles.days}>
                {week.map((d) => {
                  const past = toDay(d) < todayInZone(timezone);
                  return (
                    <button
                      key={d.toISOString()}
                      type="button"
                      disabled={past}
                      className={clsx(styles.day, isSameDay(d, toDate(effectiveDay)) && styles.daySelected)}
                      aria-pressed={isSameDay(d, toDate(effectiveDay))}
                      aria-label={format(d, "d MMMM")}
                      onClick={() => changeDay(d)}
                    >
                      <span className={styles.dayName}>{formatWeekdayShort(d)}</span>
                      <span className={styles.dayNumber}>{format(d, "d")}</span>
                    </button>
                  );
                })}
              </div>

              {availability.isError ? (
                <ErrorState compact error={availability.error} onRetry={() => availability.refetch()} />
              ) : availability.isPending && service ? (
                <div className={styles.slots}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Skeleton key={i} height={40} />
                  ))}
                </div>
              ) : specialists.data?.length === 0 ? (
                <div className={styles.noSlots}>
                  <p>Эту услугу пока не оказывает ни один мастер. Выберите другую услугу.</p>
                </div>
              ) : slots.length === 0 ? (
                <div className={styles.noSlots}>
                  <p>На этот день свободного времени нет.</p>
                  {me.isSignedIn && branch && service && !rescheduleId && (
                    <Button
                      variant="secondary"
                      size="sm"
                      iconLeft="clipboard"
                      loading={waitlist.join.isPending}
                      disabled={waitlist.join.isSuccess}
                      onClick={() =>
                        waitlist.join.mutate({
                          branchId: branch.id,
                          serviceId: service.id,
                          specialistId: specialistId || undefined,
                          preferredDate: effectiveDay,
                          preferredTimeStart: "09:00",
                          preferredTimeEnd: "21:00",
                        })
                      }
                    >
                      {waitlist.join.isSuccess ? "Вы в листе ожидания" : "Встать в лист ожидания"}
                    </Button>
                  )}
                  <InlineError error={waitlist.join.error} />
                </div>
              ) : (
                <div className={styles.slots}>
                  {slots.map((slot) => (
                    <button
                      key={slot.startAt}
                      type="button"
                      className={clsx(styles.slot, selected?.startAt === slot.startAt && styles.slotSelected)}
                      aria-pressed={selected?.startAt === slot.startAt}
                      onClick={() => setSelected(slot)}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* 02 — details */}
            {!rescheduleId && (
              <section className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 className={styles.sectionTitle}>
                    <span className={styles.sectionNo}>02</span>Ваши данные
                  </h2>
                  {!me.isSignedIn && (
                    <Link href={loginHref} className={styles.inlineLink}>
                      Уже есть аккаунт? Войти
                    </Link>
                  )}
                </div>
                {me.isResolving ? (
                  <Skeleton height={88} />
                ) : !me.isSignedIn ? (
                  <div className={styles.authPrompt}>
                    <p>Чтобы записаться, войдите или создайте аккаунт — это займёт минуту. Выбранное время сохранится.</p>
                    <div className={styles.successActions}>
                      <Button href={loginHref}>Войти</Button>
                      <Button href={`/register?next=${encodeURIComponent(`${pathname}?${searchParams}`)}`} variant="secondary">
                        Регистрация
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className={styles.grid}>
                    <Field label="Имя">
                      <Input value={me.data?.fullName ?? ""} readOnly />
                    </Field>
                    <Field label="Email">
                      <Input value={me.data?.email ?? ""} readOnly />
                    </Field>
                    <Field label="Телефон" htmlFor="phone" error={errors.phone?.message}>
                      <Input id="phone" type="tel" autoComplete="tel" placeholder="+996 700 123 456" invalid={!!errors.phone} {...register("phone")} />
                    </Field>
                    <Field label="Комментарий для мастера" htmlFor="comment" error={errors.comment?.message} className={styles.full}>
                      <Textarea id="comment" rows={2} placeholder="Например: хочу обсудить смену формы стрижки" {...register("comment")} />
                    </Field>
                  </div>
                )}
              </section>
            )}

            {mutationError && (
              <div className={styles.section}>
                <InlineError error={mutationError} />
              </div>
            )}
          </form>
        )}

        {/* Summary */}
        <aside className={styles.summary} aria-label="Ваша запись">
          <div className={styles.summaryMedia}>
            <CoverImage src={b.coverUrl} sizes="456px" />
          </div>
          <div className={styles.summaryBody}>
            <h2 className={styles.summaryName}>{b.name}</h2>
            {branch && <p className={styles.summaryAddress}>{branch.address}, {branch.city}</p>}
            <Rating value={Number(b.averageRating)} count={b.reviewsCount} format="verified" className={styles.summaryRating} />

            <hr className={styles.summaryDivider} />

            {service ? (
              <>
                <p className={styles.summaryService}>{service.name}</p>
                {service.description && <p className={styles.summaryDescription}>{service.description}</p>}
              </>
            ) : (
              <p className={styles.summaryDescription}>Выберите услугу</p>
            )}
            {chosenSpecialist && (
              <div className={styles.summarySpecialist}>
                <Avatar name={chosenSpecialist.fullName} src={chosenSpecialist.avatarUrl} size={40} />
                <div>
                  <p className={styles.specialistName}>{chosenSpecialist.fullName}</p>
                  <p className={styles.specialistRole}>{chosenSpecialist.position}</p>
                </div>
              </div>
            )}

            <div className={styles.when}>
              <Icon name="calendar" size={20} className={styles.whenIcon} />
              <div>
                <p className={styles.whenDay}>{capitalize(new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(toDate(effectiveDay)))}</p>
                <p className={styles.whenTime}>
                  {selected ? `${selected.time}–${selected.endTime}` : "Выберите время"}
                  {service && `, ${formatDuration(service.durationMinutes)}`}
                </p>
              </div>
            </div>

            {!rescheduleId && (
              <>
                <dl className={styles.totals}>
                  <div>
                    <dt>Стоимость услуги</dt>
                    <dd>{formatMoneyExact(price, b.currency)}</dd>
                  </div>
                </dl>
              </>
            )}

            {!confirmed && me.isSignedIn && (
              <Button
                type="submit"
                form="booking-form"
                size="xl"
                fullWidth
                loading={isSubmitting}
                disabled={!selected}
                className={styles.pay}
              >
                {rescheduleId ? "Перенести запись" : "Подтвердить запись"}
              </Button>
            )}
            <p className={styles.terms}>Записываясь, вы соглашаетесь с условиями сервиса и правилами отмены.</p>
            <p className={styles.cancel}>Бесплатная отмена не позднее чем за {b.cancellationWindowHours} ч до визита.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
