import { Button, EmptyState } from "@/components/ui";

export function NotSpecialist() {
  return (
    <EmptyState
      icon="user"
      title="Вы пока не мастер ни в одной студии"
      description="Попросите владельца студии добавить вас в команду по email вашего аккаунта — и здесь появится ваш график."
      action={<Button href="/customer/appointments">Мои записи как клиента</Button>}
    />
  );
}
