import type { AuthError } from "@supabase/supabase-js";

// Supabase Auth error codes → Russian text. Unknown codes fall back to the generic message.
const messages: Record<string, string> = {
  user_already_exists: "Пользователь с таким email уже существует.",
  email_exists: "Пользователь с таким email уже существует.",
  email_address_invalid: "На этот email нельзя отправить письмо. Проверьте адрес или используйте другой.",
  email_address_not_authorized: "На этот email нельзя отправить письмо. Проверьте адрес или используйте другой.",
  over_email_send_rate_limit: "Слишком много писем за короткое время. Подождите несколько минут и попробуйте снова.",
  over_request_rate_limit: "Слишком много попыток. Подождите немного и попробуйте снова.",
  weak_password: "Пароль слишком простой. Добавьте буквы, цифры и сделайте его длиннее.",
  signup_disabled: "Регистрация сейчас отключена.",
  invalid_credentials: "Неверный email или пароль.",
  email_not_confirmed: "Подтвердите email — ссылка в письме.",
};

export function authErrorMessage(error: AuthError, fallback: string) {
  return (error.code && messages[error.code]) ?? fallback;
}
