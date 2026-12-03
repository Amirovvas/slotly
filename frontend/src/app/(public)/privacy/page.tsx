import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import styles from "../info.module.scss";

export const metadata: Metadata = { title: "Политика конфиденциальности" };

export default function PrivacyPage() {
  return (
    <div className={`${styles.page} ${styles.narrow}`}>
      <PageHeader size="lg" title="Политика конфиденциальности" description="Редакция от 2 декабря 2026 г." />
      <p className={styles.notice}>Черновик. Финальный текст должен подготовить и согласовать юрист до запуска.</p>
      <div className={styles.prose}>
        <h2>Какие данные мы собираем</h2>
        <ul>
          <li>Имя, email и телефон — для записи и уведомлений.</li>
          <li>История записей и платежей — для работы личного кабинета.</li>
        </ul>
        <h2>Как мы их используем</h2>
        <p>Только для оказания услуг Slotly: записи, напоминаний и поддержки. Студия видит лишь данные, необходимые для визита.</p>
        <h2>Платёжные данные</h2>
        <p>Данные карт обрабатывает платёжный провайдер. Slotly их не получает и не хранит.</p>
        <h2>Ваши права</h2>
        <p>Вы можете запросить выгрузку или удаление своих данных через поддержку.</p>
      </div>
    </div>
  );
}
