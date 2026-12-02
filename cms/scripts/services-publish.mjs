// Записать услуги в CMS (коллекция services) из JSON-файла, вместе с их вопросами (service_faq)
// и «похожими услугами» (services_related). Услуга ищется по slug: есть — обновляется, нет — создаётся
// в конце списка. Другие услуги, их вопросы и связи не трогаются.
// Формат: [{ slug, direction, title, short, description, audience, works[], steps[], faq[{q,a}], related[slug] }]
// Запуск: node scripts/services-publish.mjs content/services-2026-12.json
import { readFileSync } from "node:fs";
import { login, api } from "./lib.mjs";

const file = process.argv[2];
if (!file) throw new Error("Укажите файл с услугами");
const services = JSON.parse(readFileSync(file, "utf8"));
await login();

const idBySlug = async (collection, slug) =>
  (
    await api(
      "GET",
      `/items/${collection}?filter[slug][_eq]=${encodeURIComponent(slug)}&fields=id&limit=1`,
    )
  )?.data?.[0]?.id ?? null;

const maxSort =
  (await api("GET", "/items/services?sort=-sort&fields=sort&limit=1"))?.data?.[0]?.sort ?? 0;
let nextSort = maxSort;

const ids = {};
for (const s of services) {
  const direction = await idBySlug("directions", s.direction);
  if (!direction) throw new Error(`нет направления ${s.direction} для ${s.slug}`);
  const row = {
    status: "published",
    slug: s.slug,
    title: s.title,
    short: s.short,
    description: s.description,
    audience_text: s.audience ?? "",
    steps: (s.steps ?? []).map((title) => ({ title })),
    works: (s.works ?? []).map((title) => ({ title })),
    direction,
  };
  const found = await idBySlug("services", s.slug);
  if (found) {
    await api("PATCH", `/items/services/${found}`, row);
    ids[s.slug] = found;
    console.log("обновлена:", s.slug);
  } else {
    nextSort += 1;
    ids[s.slug] = (await api("POST", "/items/services", { ...row, sort: nextSort })).data.id;
    console.log("создана:", s.slug, "sort", nextSort);
  }
}

for (const s of services) {
  const id = ids[s.slug];
  // вопросы этой услуги пересоздаются целиком
  const oldFaq = (
    await api("GET", `/items/service_faq?filter[service][_eq]=${id}&fields=id&limit=-1`)
  ).data.map((x) => x.id);
  if (oldFaq.length) await api("DELETE", "/items/service_faq", oldFaq);
  if (s.faq?.length)
    await api(
      "POST",
      "/items/service_faq",
      s.faq.map((f, i) => ({
        status: "published",
        sort: i + 1,
        question: f.q,
        answer: f.a,
        service: id,
      })),
    );
  // «похожие услуги» этой услуги пересоздаются целиком
  const oldRel = (
    await api("GET", `/items/services_related?filter[services_id][_eq]=${id}&fields=id&limit=-1`)
  ).data.map((x) => x.id);
  if (oldRel.length) await api("DELETE", "/items/services_related", oldRel);
  const rel = [];
  for (const r of s.related ?? []) {
    const rid = ids[r] ?? (await idBySlug("services", r));
    if (rid) rel.push({ services_id: id, related_services_id: rid });
    else console.log("нет похожей услуги:", r);
  }
  if (rel.length) await api("POST", "/items/services_related", rel);
  console.log("вопросов:", s.faq?.length ?? 0, "похожих:", rel.length, "—", s.slug);
}
console.log("готово, услуг:", services.length);
