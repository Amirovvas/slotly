"use client";

import { useState, type ComponentProps } from "react";
import { Icon, Input } from "@/components/ui";
import styles from "./PasswordInput.module.scss";

type Props = Omit<ComponentProps<typeof Input>, "type" | "suffix">;

export function PasswordInput(props: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      suffix={
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
        >
          <Icon name={visible ? "eyeOff" : "eye"} size={18} />
        </button>
      }
    />
  );
}
