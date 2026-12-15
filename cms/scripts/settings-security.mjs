// Защита входа в админку: после 5 неверных паролей подряд учётная запись блокируется (разблокировать —
// docker compose exec cms npx directus users ... или другой администратор). Меняет только auth_login_attempts.
// Согласовано с заказчиком 16.12.2026.
import { login, api } from "./lib.mjs";

await login();
const get = async () => (await api("GET", "/settings?fields=auth_login_attempts"))?.data;
console.log("было:", JSON.stringify(await get()));
await api("PATCH", "/settings", { auth_login_attempts: 5 });
console.log("стало:", JSON.stringify(await get()));
