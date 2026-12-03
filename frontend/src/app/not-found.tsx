import { Button, EmptyState, Logo } from "@/components/ui";
import styles from "./not-found.module.scss";

export default function NotFound() {
  return (
    <div className={styles.page}>
      <Logo />
      <EmptyState
        icon="search"
        title="Страница не найдена"
        description="Возможно, ссылка устарела или в адресе опечатка."
        action={<Button href="/">На главную</Button>}
      />
    </div>
  );
}
