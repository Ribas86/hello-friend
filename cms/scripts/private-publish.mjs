// Записать в CMS страницы «Частным клиентам» (private_objects) и их варианты решения (private_solutions).
// Объект ищется по slug: есть — обновляется, нет — создаётся. Варианты объекта из файла пересоздаются целиком.
// Схемы: в scheme указывается {{file:имя.jpg}} — файл из папки media рядом с JSON загружается в CMS,
// если файла с таким именем ещё нет.
// Запуск: node scripts/private-publish.mjs content/private-2026-12.json
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { login, api, authHeader, baseUrl } from "./lib.mjs";

const file = process.argv[2];
if (!file) throw new Error("Укажите файл");
const objects = JSON.parse(readFileSync(file, "utf8"));
const mediaDir = join(dirname(file), "media");
await login();

async function fileId(ref) {
  const name = /^\{\{file:([^}]+)\}\}$/.exec(ref ?? "")?.[1];
  if (!name) return null;
  const found = (
    await api(
      "GET",
      `/files?filter[filename_download][_eq]=${encodeURIComponent(name)}&fields=id&limit=1`,
    )
  )?.data;
  if (found?.[0]?.id) return found[0].id;
  const path = join(mediaDir, name);
  if (!existsSync(path)) throw new Error(`нет файла ${path}`);
  const form = new FormData();
  form.append("title", name);
  form.append("file", new Blob([readFileSync(path)], { type: "image/jpeg" }), name);
  const r = await fetch(`${baseUrl()}/files`, {
    method: "POST",
    headers: authHeader(),
    body: form,
  });
  if (!r.ok) throw new Error(`upload ${name} -> ${r.status}: ${await r.text()}`);
  const id = (await r.json()).data.id;
  console.log("файл загружен:", name);
  return id;
}

let sort = 0;
for (const o of objects) {
  sort += 1;
  const { solutions = [], faq = [], ...rest } = o;
  const row = {
    ...rest,
    faq: faq.map((x) => ({ question: x.q, answer: x.a })),
    status: "published",
    sort,
  };
  const found = (await api("GET", `/items/private_objects?filter[slug][_eq]=${o.slug}&fields=id`))
    ?.data;
  const id = found?.[0]?.id ?? (await api("POST", "/items/private_objects", row)).data.id;
  if (found?.[0]?.id) await api("PATCH", `/items/private_objects/${id}`, row);

  const old =
    (await api("GET", `/items/private_solutions?filter[object][_eq]=${id}&fields=id&limit=-1`))
      ?.data ?? [];
  if (old.length)
    await api(
      "DELETE",
      "/items/private_solutions",
      old.map((x) => x.id),
    );
  let sSort = 0;
  for (const s of solutions) {
    sSort += 1;
    await api("POST", "/items/private_solutions", {
      object: id,
      status: "published",
      sort: sSort,
      title: s.title,
      summary: s.summary ?? "",
      items: s.items ?? [],
      price_from: s.price_from ?? null,
      scheme: await fileId(s.scheme),
    });
  }
  console.log(found?.[0]?.id ? "обновлён" : "создан", o.slug, "| вариантов:", solutions.length);
}
console.log("готово");
