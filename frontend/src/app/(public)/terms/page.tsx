import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import styles from "../info.module.scss";

export const metadata: Metadata = { title: "Условия сервиса" };

export default function TermsPage() {
  return (
    <div className={`${styles.page} ${styles.narrow}`}>
      <PageHeader size="lg" title="Условия сервиса" description="Редакция от 2 декабря 2026 г." />
      <p className={styles.notice}>Черновик. Финальный текст должен подготовить и согласовать юрист до запуска.</p>
      <div className={styles.prose}>
        <h2>1. Общие положения</h2>
        <p>Slotly — платформа для онлайн-записи к мастерам и управления бизнесом в сфере услуг.</p>
        <h2>2. Запись и отмена</h2>
        <ul>
          <li>Запись считается созданной после подтверждения в сервисе.</li>
          <li>Правила отмены и переноса устанавливает каждая студия и показывает их до записи.</li>
        </ul>
        <h2>3. Оплата</h2>
        <p>Slotly не принимает платежи. Услуги оплачиваются напрямую в студии.</p>
        <h2>4. Отзывы</h2>
        <p>Отзыв может оставить только клиент, визит которого состоялся.</p>
      </div>
    </div>
  );
}
