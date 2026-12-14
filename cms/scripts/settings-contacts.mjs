// Записать контакты компании в «Настройки сайта» (site_settings): телефон, почта, часы работы.
// Меняет только эти три поля; остальные настройки не трогает. Значения подтверждены заказчиком 14.12.2026.
import { login, api } from "./lib.mjs";

const fields = "phone,email,work_hours";
const values = {
  phone: "+7 (495) 127-01-45",
  email: "info@kveliti.ru",
  work_hours: "Пн–Пт 9:00–18:00",
};
await login();
console.log(
  "было:",
  JSON.stringify((await api("GET", `/items/site_settings?fields=${fields}`))?.data),
);
await api("PATCH", "/items/site_settings", values);
console.log(
  "стало:",
  JSON.stringify((await api("GET", `/items/site_settings?fields=${fields}`))?.data),
);
