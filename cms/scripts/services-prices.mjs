// Добавить цены в «Состав работ» существующих услуг, не трогая остальное содержимое.
// Файл: { "<slug услуги>": ["Работа — 1 234 ₽", ...] }. Строки с ценой (со знаком ₽), которые уже были
// в составе работ, заменяются новыми; строки без цены остаются как есть. В описание один раз
// дописывается оговорка (прежняя формулировка заменяется), что цены — за работу, с НДС, без оборудования.
// Запуск: node scripts/services-prices.mjs content/service-prices-2026-12.json
import { readFileSync } from "node:fs";
import { login, api } from "./lib.mjs";

const file = process.argv[2];
if (!file) throw new Error("Укажите файл с ценами");
const prices = JSON.parse(readFileSync(file, "utf8"));
const NOTE = "Цены ниже — за работу, с НДС 5 %, без стоимости оборудования.";
// прежняя формулировка оговорки — заменяется на новую
const OLD_NOTE = "Цены в составе работ — за работу, с НДС 5 %, без стоимости оборудования.";
await login();

for (const [slug, lines] of Object.entries(prices)) {
  const row = (
    await api(
      "GET",
      `/items/services?filter[slug][_eq]=${encodeURIComponent(slug)}&fields=id,works,description&limit=1`,
    )
  )?.data?.[0];
  if (!row) {
    console.log("нет услуги:", slug);
    continue;
  }
  const titles = (Array.isArray(row.works) ? row.works : [])
    .map((w) => (typeof w === "string" ? w : w?.title))
    .filter((t) => typeof t === "string" && t.trim() && !t.includes("₽"));
  const works = [...titles, ...lines].map((title) => ({ title }));
  const current = (row.description ?? "").replace(OLD_NOTE, NOTE);
  const description = current.includes(NOTE) ? current : `${current.trim()} ${NOTE}`.trim();
  await api("PATCH", `/items/services/${row.id}`, { works, description });
  console.log(`${slug}: работ без цены ${titles.length}, с ценой ${lines.length}`);
}
console.log("готово");
