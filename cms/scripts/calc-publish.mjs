// Записать настройки калькулятора в CMS из JSON-файла.
// Позиции прайса (calc_price_items) ищутся по названию: есть — обновляется цена, нет — создаются.
// Сценарии ищутся по slug: есть — обновляются, нет — создаются. Вопросы, варианты и правила
// сценариев из файла пересоздаются целиком. Сценарии, которых нет в файле, не трогаются.
// Настройки (calc_settings) перезаписываются значениями из файла.
// Формат: { priceItems:[{key,title,unit,price}], scenarios:[{slug,title,description,questions[]}], settings{} }
// Запуск: node scripts/calc-publish.mjs content/calc-2027.json
import { readFileSync } from "node:fs";
import { login, api } from "./lib.mjs";

const file = process.argv[2];
if (!file) throw new Error("Укажите файл калькулятора");
const cfg = JSON.parse(readFileSync(file, "utf8"));
await login();

const list = async (path) => (await api("GET", path))?.data ?? [];

// что уже было в базе — для журнала
const before = {
  scenarios: await list("/items/calc_scenarios?limit=-1&fields=id,slug,title,is_active"),
  items: await list("/items/calc_price_items?limit=-1&fields=id,title,price"),
};
console.log(
  "было в базе: сценариев",
  before.scenarios.length,
  before.scenarios.map((s) => s.slug ?? s.title).join(", ") || "—",
  "| позиций прайса",
  before.items.length,
);

// 1. позиции прайса
const itemId = {};
for (const p of cfg.priceItems) {
  const row = { title: p.title, unit: p.unit, price: p.price, note: p.note ?? null };
  const found = before.items.find((x) => x.title === p.title);
  if (found) {
    await api("PATCH", `/items/calc_price_items/${found.id}`, row);
    itemId[p.key] = found.id;
  } else {
    itemId[p.key] = (await api("POST", "/items/calc_price_items", row)).data.id;
  }
}
console.log("позиций прайса записано:", cfg.priceItems.length);

const ruleRows = (rules, link) =>
  (rules ?? []).map((r) => {
    if (!itemId[r.item]) throw new Error(`нет позиции прайса ${r.item}`);
    return {
      ...link,
      price_item: itemId[r.item],
      formula: r.formula,
      multiplier: r.multiplier ?? 1,
    };
  });

// 2. сценарии
let sort = 0;
for (const s of cfg.scenarios) {
  sort += 1;
  const row = {
    title: s.title,
    slug: s.slug,
    description: s.description ?? "",
    is_active: true,
    sort,
  };
  const found = before.scenarios.find((x) => x.slug === s.slug);
  let id;
  if (found) {
    id = found.id;
    await api("PATCH", `/items/calc_scenarios/${id}`, row);
    // старые вопросы сценария вместе с вариантами и правилами
    const qIds = (
      await list(`/items/calc_questions?filter[scenario][_eq]=${id}&fields=id&limit=-1`)
    ).map((q) => q.id);
    if (qIds.length) {
      const oIds = (
        await list(`/items/calc_options?filter[question][_in]=${qIds.join(",")}&fields=id&limit=-1`)
      ).map((o) => o.id);
      const rIds = [
        ...(await list(
          `/items/calc_rules?filter[question][_in]=${qIds.join(",")}&fields=id&limit=-1`,
        )),
        ...(oIds.length
          ? await list(`/items/calc_rules?filter[option][_in]=${oIds.join(",")}&fields=id&limit=-1`)
          : []),
      ].map((r) => r.id);
      if (rIds.length) await api("DELETE", "/items/calc_rules", [...new Set(rIds)]);
      // ссылки show_if_option снимаем до удаления вариантов
      await api("PATCH", "/items/calc_questions", { keys: qIds, data: { show_if_option: null } });
      if (oIds.length) await api("DELETE", "/items/calc_options", oIds);
      await api("DELETE", "/items/calc_questions", qIds);
    }
  } else {
    id = (await api("POST", "/items/calc_scenarios", row)).data.id;
  }

  let qSort = 0;
  let nRules = 0;
  for (const q of s.questions) {
    qSort += 1;
    const qId = (
      await api("POST", "/items/calc_questions", {
        scenario: id,
        text: q.text,
        kind: q.kind,
        unit: q.unit ?? null,
        is_required: q.required !== false,
        sort: qSort,
      })
    ).data.id;
    const rules = ruleRows(q.rules, { question: qId, option: null });
    let oSort = 0;
    for (const o of q.options ?? []) {
      oSort += 1;
      const oId = (
        await api("POST", "/items/calc_options", {
          question: qId,
          label: o.label,
          value_number: o.value ?? null,
          sort: oSort,
        })
      ).data.id;
      rules.push(...ruleRows(o.rules, { option: oId, question: null }));
    }
    if (rules.length) await api("POST", "/items/calc_rules", rules);
    nRules += rules.length;
  }
  console.log(
    found ? "обновлён" : "создан",
    "сценарий:",
    s.slug,
    "| вопросов",
    s.questions.length,
    "| правил",
    nRules,
  );
}

// 3. настройки
await api("PATCH", "/items/calc_settings", cfg.settings);
console.log("настройки записаны: разброс ±", cfg.settings.range_percent, "%");
