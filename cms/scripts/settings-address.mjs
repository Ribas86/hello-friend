// Адрес компании в «Настройках сайта» (site_settings.address): добавлено помещение. Меняет только это поле.
// Значение подтверждено заказчиком 16.12.2026.
import { login, api } from "./lib.mjs";

const address = "127106, г. Москва, ул. Гостиничная, д. 5, пом. 5";
await login();
console.log(
  "было:",
  JSON.stringify((await api("GET", "/items/site_settings?fields=address"))?.data),
);
await api("PATCH", "/items/site_settings", { address });
console.log(
  "стало:",
  JSON.stringify((await api("GET", "/items/site_settings?fields=address"))?.data),
);
