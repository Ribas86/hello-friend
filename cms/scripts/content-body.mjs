// Записать подробные тексты («Подробнее», поле body) направлений и услуг, а для услуг — ещё
// состав работ и этапы, если они есть в файле. Поле body создаётся, если его ещё нет.
// Меняются только указанные в файле поля указанных записей; остальное не трогается.
// Формат: { directions: [{ slug, body }], services: [{ slug, body, works?[], steps?[] }] }
// Запуск: node scripts/content-body.mjs content/body-2026-12.json
import { readFileSync } from "node:fs";
import { login, api } from "./lib.mjs";

const file = process.argv[2];
if (!file) throw new Error("Укажите файл с текстами");
const content = JSON.parse(readFileSync(file, "utf8"));
await login();

const NOTE =
  "Подробный текст под первым экраном. Абзацы — через пустую строку, список — строки с «- », ссылка — [текст](/адрес).";
for (const collection of ["directions", "services"]) {
  const has = await api("GET", `/fields/${collection}/body`).catch(() => null);
  if (has?.data) {
    console.log(`поле ${collection}.body уже есть`);
  } else {
    await api("POST", `/fields/${collection}`, {
      field: "body",
      type: "text",
      meta: { interface: "input-multiline", note: NOTE },
      schema: {},
    });
    console.log(`создано поле ${collection}.body`);
  }
}

const find = async (collection, slug, fields) =>
  (
    await api(
      "GET",
      `/items/${collection}?filter[slug][_eq]=${encodeURIComponent(slug)}&fields=${fields}&limit=1`,
    )
  )?.data?.[0] ?? null;

for (const [collection, items] of [
  ["directions", content.directions ?? []],
  ["services", content.services ?? []],
]) {
  for (const x of items) {
    const fields = collection === "services" ? "id,body,works,steps" : "id,body";
    const cur = await find(collection, x.slug, fields);
    if (!cur) throw new Error(`нет записи ${collection}/${x.slug}`);
    const row = { body: x.body };
    if (x.works) row.works = x.works.map((title) => ({ title }));
    if (x.steps) row.steps = x.steps.map((title) => ({ title }));
    const t = (v) => (v ?? []).map((w) => (typeof w === "string" ? w : w?.title));
    const was = JSON.stringify({ body: cur.body ?? "", works: t(cur.works), steps: t(cur.steps) });
    await api("PATCH", `/items/${collection}/${cur.id}`, row);
    console.log(
      `${collection}/${x.slug}: обновлено (${Object.keys(row).join(", ")}); было: ${was}`,
    );
  }
}
