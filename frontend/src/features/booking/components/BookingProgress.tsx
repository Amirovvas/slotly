import clsx from "clsx";
import { Fragment } from "react";
import { Icon } from "@/components/ui";
import styles from "./BookingProgress.module.scss";

const steps = ["Выбор услуги", "Ваши данные", "Подтверждение"];

/** Figma booking progress: done (brand + check) → current (primary + number) → upcoming (muted). */
export function BookingProgress({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className={styles.progress} aria-label="Шаги записи">
      {steps.map((label, index) => {
        const step = index + 1;
        const state = step < current ? "done" : step === current ? "current" : "upcoming";
        return (
          <Fragment key={label}>
            {index > 0 && <li className={styles.connector} aria-hidden="true" />}
            <li className={clsx(styles.step, styles[state])} aria-current={state === "current" ? "step" : undefined}>
              <span className={styles.circle}>{state === "done" ? <Icon name="checkSm" size={16} /> : step}</span>
              <span className={styles.label}>{label}</span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
