import type { Metadata } from "next";
import Image from "next/image";
import { Button } from "@/components/ui";
import styles from "../info.module.scss";

export const metadata: Metadata = { title: "Slotly для бизнеса" };

const features: { title: string; text: string }[] = [
  { title: "Клиенты записываются сами", text: "Страница студии со свободным временем мастеров. Запись приходит в кабинет, а не в мессенджер." },
  { title: "Одно время — одна запись", text: "Сервер проверяет расписание мастера в момент записи, поэтому два клиента не попадут на один слот." },
  { title: "Команда и филиалы", text: "Рабочие часы, перерывы и выходные каждого мастера. Несколько филиалов в одном кабинете." },
  { title: "Клиентская база", text: "Все клиенты студии с историей визитов и контактами в одном списке." },
  { title: "Отзывы только после визита", text: "Оставить отзыв может клиент, у которого запись завершена." },
  { title: "Лист ожидания и баллы", text: "Освободившееся время предлагается клиентам из листа ожидания, за визиты начисляются баллы." },
];

export default function ForBusinessPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div>
          <h1 className={styles.title}>Онлайн-запись для салона, барбершопа или кабинета массажа</h1>
          <p className={styles.lead}>
            Подключите студию, добавьте услуги и мастеров — и отправьте клиентам ссылку на запись.
          </p>
          <div className={styles.actions}>
            <Button href="/register" size="lg">
              Подключить студию
            </Button>
            <Button href="/owner" variant="secondary" size="lg">
              Посмотреть кабинет
            </Button>
          </div>
        </div>
        <div className={styles.heroMedia}>
          <Image src="/images/modern-barber.png" alt="" fill sizes="(min-width: 1024px) 560px, 100vw" />
        </div>
      </section>

      <section>
        <h2 className={styles.sectionTitle}>Что есть в кабинете</h2>
        <dl className={styles.features}>
          {features.map((f) => (
            <div key={f.title} className={styles.feature}>
              <dt className={styles.featureTitle}>{f.title}</dt>
              <dd className={styles.featureText}>{f.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
