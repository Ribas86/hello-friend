// Поменять только дату публикации статей: { "slug": "2026-11-19T09:00:00Z", ... }.
// Тексты, обложки и темы не трогаются.
// Запуск: node scripts/articles-dates.mjs content/article-dates-2026-12-06.json
import { readFileSync } from "node:fs";
import { login, api } from "./lib.mjs";

const file = process.argv[2];
if (!file) throw new Error("Укажите файл с датами");
const dates = JSON.parse(readFileSync(file, "utf8"));
await login();
for (const [slug, date] of Object.entries(dates)) {
  const found = (
    await api("GET", `/items/articles?filter[slug][_eq]=${slug}&fields=id,published_at`)
  )?.data;
  if (!found?.[0]) {
    console.log("нет статьи:", slug);
    continue;
  }
  await api("PATCH", `/items/articles/${found[0].id}`, { published_at: date });
  console.log(slug, found[0].published_at, "→", date);
}
console.log("готово");
