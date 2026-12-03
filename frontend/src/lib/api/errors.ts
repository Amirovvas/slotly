import { ApiError } from "./client";

// The API returns English messages; the UI is Russian. Known business errors
// are translated; everything else falls back to a status-based message.
const known: [RegExp, string][] = [
  [/no longer available/i, "Это время уже заняли. Выберите другой слот."],
  [/Free cancellation is available up to (\d+)/i, "Бесплатная отмена доступна не позднее чем за $1 ч до визита."],
  [/Rescheduling is available up to (\d+)/i, "Перенос доступен не позднее чем за $1 ч до визита."],
  [/Cannot change status/i, "Этот статус уже нельзя изменить."],
  [/Visit has not started/i, "Визит ещё не начался."],
  [/already been reviewed/i, "Вы уже оставили отзыв об этом визите."],
  [/only completed visits/i, "Отзыв можно оставить только после визита."],
  [/Not enough points/i, "Недостаточно баллов."],
  [/Slug is already taken/i, "Такой адрес страницы уже занят."],
  [/No Slotly account with this email/i, "Пользователь с таким email не найден. Попросите мастера сначала зарегистрироваться."],
  [/already works at this branch/i, "Этот мастер уже работает в филиале."],
  [/No active offer|offer has expired/i, "Предложение больше не действует."],
  [/Specialist does not provide/i, "Мастер не оказывает эту услугу в этом филиале."],
  [/too large/i, "Файл слишком большой."],
  [/Only JPEG, PNG or WebP/i, "Подходят только JPG, PNG или WebP."],
  [/uploads are not configured/i, "Загрузка файлов пока недоступна."],
  [/Could not store the file/i, "Не удалось сохранить файл. Попробуйте ещё раз."],
];

const byStatus: Record<number, string> = {
  400: "Проверьте введённые данные.",
  401: "Войдите в аккаунт, чтобы продолжить.",
  403: "Недостаточно прав для этого действия.",
  404: "Не найдено.",
  409: "Действие сейчас недоступно.",
  429: "Слишком много запросов. Попробуйте через минуту.",
  503: "Сервис временно недоступен.",
};

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    for (const [re, text] of known) {
      const m = err.message.match(re);
      if (m) return text.replace("$1", m[1] ?? "");
    }
    if (err.status === undefined) return "Сервер недоступен. Проверьте подключение.";
    return byStatus[err.status] ?? "Что-то пошло не так. Попробуйте ещё раз.";
  }
  return "Что-то пошло не так. Попробуйте ещё раз.";
}

export const isStatus = (err: unknown, status: number) => err instanceof ApiError && err.status === status;
