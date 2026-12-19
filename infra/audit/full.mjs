// Полный обход сайта для проверки перед открытием индексации: страницы, ссылки, картинки, мета-теги, дубли.
// Только чтение. node infra/audit/full.mjs https://kveliti.ru > report.md  (JSON — в full.json)
import { writeFileSync } from "node:fs";

const base = process.argv[2] ?? "https://kveliti.ru";
const host = new URL(base).host;
const UA = "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)";
const pick = (re, s) => (re.exec(s)?.[1] ?? "").trim();
const all = (re, s) => [...s.matchAll(re)].map((m) => m[1]);
const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
const strip = (s) =>
  decode(
    s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " "),
  )
    .replace(/&nbsp;| /g, " ")
    .replace(/\s+/g, " ")
    .trim();

async function get(url, { method = "GET", body = true } = {}) {
  const t = Date.now();
  try {
    const r = await fetch(url, {
      method,
      headers: { "user-agent": UA },
      redirect: "manual",
      signal: AbortSignal.timeout(25000),
    });
    const text = body && r.status < 300 && method === "GET" ? await r.text() : "";
    return {
      status: r.status,
      ms: Date.now() - t,
      loc: r.headers.get("location"),
      type: r.headers.get("content-type") ?? "",
      xrobots: r.headers.get("x-robots-tag"),
      cache: r.headers.get("cache-control"),
      len: Number(r.headers.get("content-length")) || text.length,
      text,
    };
  } catch (e) {
    return { status: 0, ms: Date.now() - t, err: String(e).slice(0, 120), text: "" };
  }
}

const pages = new Map();
const linkFrom = new Map(); // ссылка -> страницы, где она встречается
const resources = new Map(); // картинки и файлы -> страницы
const external = new Map();
const queue = ["/"];
const note = (map, k, p) => {
  if (!map.has(k)) map.set(k, new Set());
  map.get(k).add(p);
};

const sm = await get(base + "/sitemap.xml");
const sitemap = all(/<loc>([^<]+)<\/loc>/g, sm.text).map((u) => new URL(u).pathname);
const robots = await get(base + "/robots.txt");
queue.push(...sitemap);

while (queue.length && pages.size < 500) {
  const p = queue.shift();
  if (pages.has(p)) continue;
  const r = await get(base + p);
  const rec = {
    path: p,
    status: r.status,
    ms: r.ms,
    loc: r.loc,
    len: r.len,
    xrobots: r.xrobots,
    err: r.err,
  };
  pages.set(p, rec);
  if (r.status >= 300 && r.status < 400 && r.loc) {
    const to = new URL(r.loc, base);
    if (to.host === host && !pages.has(to.pathname)) queue.push(to.pathname);
    continue;
  }
  if (!(r.type ?? "").includes("text/html") || !r.text) continue;
  const b = r.text;
  const head = pick(/<head[^>]*>([\s\S]*?)<\/head>/i, b);
  const main = b.replace(
    /<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>|<nav[\s\S]*?<\/nav>/gi,
    " ",
  );
  const imgs = all(/<img([^>]*)>/gi, b);
  Object.assign(rec, {
    lang: pick(/<html[^>]+lang="([^"]*)"/i, b),
    viewport: /name="viewport"/.test(head),
    title: decode(pick(/<title[^>]*>([^<]*)<\/title>/i, head)),
    description: decode(pick(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i, head)),
    robotsMeta: all(/<meta[^>]+name="robots"[^>]+content="([^"]*)"/gi, head),
    canonical: pick(/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i, head),
    ogTitle: !!pick(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/i, head),
    ogImage: pick(/<meta[^>]+property="og:image"[^>]+content="([^"]*)"/i, head),
    h1: all(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, b).map(strip),
    ld: all(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi, b).flatMap((j) => {
      try {
        const x = JSON.parse(j);
        return (Array.isArray(x) ? x : (x["@graph"] ?? [x])).map((y) => y["@type"]);
      } catch {
        return ["INVALID"];
      }
    }),
    words: strip(main)
      .split(" ")
      .filter((w) => /[а-яё]/i.test(w)).length,
    imgs: imgs.length,
    imgsNoAlt: imgs.filter((a) => !/\balt="[^"]+"/.test(a)).length,
    imgsNoSize: imgs.filter((a) => !/\bwidth=/.test(a) || !/\bheight=/.test(a)).length,
    mixed: all(/(?:src|href)="(http:\/\/[^"]+)"/g, b).filter(
      (u) => !u.startsWith("http://www.w3.org"),
    ),
    blankNoRel: all(/<a([^>]*target="_blank"[^>]*)>/gi, b).filter(
      (a) => !/rel="[^"]*noopener/.test(a),
    ).length,
  });
  for (const h of new Set(all(/<a[^>]+href="([^"]+)"/gi, b))) {
    if (/^(tel:|mailto:|#|javascript:)/.test(h)) continue;
    const u = new URL(decode(h), base + p);
    if (u.host === host) {
      const path = u.pathname;
      if (
        /^\/(assets|media)\//.test(path) ||
        /\.(jpe?g|png|webp|svg|pdf|ico|xml|txt)$/.test(path)
      ) {
        note(resources, path, p);
        continue;
      }
      note(linkFrom, path, p);
      if (!pages.has(path) && !queue.includes(path)) queue.push(path);
    } else if (/^https?:/.test(u.protocol)) note(external, u.href, p);
  }
  for (const a of imgs) {
    for (const s of [
      pick(/\bsrc="([^"]+)"/, a),
      ...pick(/\bsrcset="([^"]+)"/, a)
        .split(",")
        .map((x) => x.trim().split(" ")[0]),
    ]) {
      if (!s || s.startsWith("data:")) continue;
      const u = new URL(decode(s), base + p);
      if (u.host === host) note(resources, u.pathname + u.search, p);
      else note(external, u.href, p);
    }
  }
  for (const s of [
    ...all(/<link[^>]+href="(\/[^"]+\.(?:css|woff2?|png|svg|ico|webmanifest))"/gi, head),
    ...all(/<script[^>]+src="(\/[^"]+)"/gi, b),
  ])
    note(resources, s, p);
}

// Ресурсы и внешние ссылки
const resStatus = {};
for (const [r] of resources) {
  const x = await get(base + r, { body: false });
  resStatus[r] = { status: x.status, len: x.len, cache: x.cache };
}
const extStatus = {};
for (const [u] of external) {
  let x = await get(u, { method: "HEAD", body: false });
  if (x.status === 405 || x.status === 403 || x.status === 0) x = await get(u, { body: false });
  extStatus[u] = x.status;
}
// Редиректы и 404
const extra = {};
for (const p of [
  "/Services",
  "/services/",
  "/no-such-page-xyz",
  "/articles/no-such-article",
  "/services/no-such-service",
  "/index.html",
  "/?utm_source=test",
  "//services",
]) {
  const x = await get(base + p, { body: true });
  extra[p] = {
    status: x.status,
    loc: x.loc,
    robots: all(/<meta[^>]+name="robots"[^>]+content="([^"]*)"/gi, x.text),
  };
}
for (const p of ["http://kveliti.ru/", "https://www.kveliti.ru/prices"]) {
  const x = await get(p, { body: false });
  extra[p] = { status: x.status, loc: x.loc };
}

const list = [...pages.values()];
writeFileSync(
  "full.json",
  JSON.stringify(
    {
      base,
      sitemap,
      robots: robots.text,
      pages: list,
      resStatus,
      extStatus,
      extra,
      linkFrom: Object.fromEntries([...linkFrom].map(([k, v]) => [k, [...v]])),
    },
    null,
    1,
  ),
);

// ===== Отчёт =====
const html = list.filter((p) => p.title !== undefined);
const out = [];
const sec = (t, rows) => {
  out.push(`\n## ${t} (${rows.length})`);
  for (const r of rows.slice(0, 60)) out.push(`- ${r}`);
  if (rows.length > 60) out.push(`- … ещё ${rows.length - 60}`);
};
out.push(
  `# Аудит ${base}\nСтраниц обойдено: ${list.length}, HTML: ${html.length}, в sitemap: ${sitemap.length}, ресурсов: ${resources.size}, внешних ссылок: ${external.size}`,
);
out.push("\n## robots.txt\n```\n" + robots.text.trim() + "\n```");
sec(
  "Страницы не 200",
  list
    .filter((p) => p.status !== 200)
    .map(
      (p) =>
        `${p.path} → ${p.status}${p.loc ? " " + p.loc : ""} (ссылаются: ${[...(linkFrom.get(p.path) ?? [])].slice(0, 3).join(", ")})`,
    ),
);
sec(
  "Битые ресурсы (картинки, файлы)",
  Object.entries(resStatus)
    .filter(([, v]) => v.status !== 200)
    .map(([k, v]) => `${k} → ${v.status} (на ${[...resources.get(k)].slice(0, 3).join(", ")})`),
);
sec(
  "Внешние ссылки не 2xx/3xx",
  Object.entries(extStatus)
    .filter(([, s]) => !(s >= 200 && s < 400))
    .map(([k, s]) => `${k} → ${s} (на ${[...external.get(k)].slice(0, 3).join(", ")})`),
);
sec(
  "Внешние ссылки (все)",
  [...external.keys()].map((u) => `${u} → ${extStatus[u]}`),
);
const inSm = new Set(sitemap);
sec(
  "В sitemap, но не 200",
  sitemap.filter((p) => pages.get(p)?.status !== 200).map((p) => `${p} → ${pages.get(p)?.status}`),
);
sec(
  "В sitemap, но страница noindex",
  sitemap
    .filter((p) =>
      (pages.get(p)?.robotsMeta ?? []).some((m) => /noindex/.test(m) && !/nofollow/.test(m)),
    )
    .map((p) => p),
);
sec(
  "200-страницы без noindex, которых нет в sitemap",
  html
    .filter(
      (p) =>
        p.status === 200 &&
        !inSm.has(p.path) &&
        !(p.robotsMeta ?? []).some((m) => /noindex, follow/.test(m)),
    )
    .map((p) => p.path),
);
const dup = (key) => {
  const m = new Map();
  for (const p of html) {
    const v = p[key];
    if (!v) continue;
    note(m, v, p.path);
  }
  return [...m]
    .filter(([, s]) => s.size > 1)
    .map(([v, s]) => `«${v.slice(0, 90)}» — ${[...s].join(", ")}`);
};
sec("Дубли title", dup("title"));
sec("Дубли description", dup("description"));
sec(
  "Без title / description",
  html
    .filter((p) => !p.title || !p.description)
    .map((p) => `${p.path}: title=${!!p.title} desc=${!!p.description}`),
);
sec(
  "Длинный title (>70)",
  html.filter((p) => p.title.length > 70).map((p) => `${p.path} (${p.title.length}): ${p.title}`),
);
sec(
  "Описание короче 70 или длиннее 170",
  html
    .filter((p) => p.description && (p.description.length < 70 || p.description.length > 170))
    .map((p) => `${p.path} (${p.description.length})`),
);
sec(
  "H1: нет или больше одного",
  html
    .filter((p) => p.h1.length !== 1)
    .map((p) => `${p.path}: ${p.h1.length} — ${p.h1.join(" | ").slice(0, 100)}`),
);
sec(
  "Canonical не совпадает с адресом",
  html
    .filter(
      (p) =>
        p.status === 200 &&
        p.canonical !== base + (p.path === "/" ? "" : p.path) &&
        p.canonical !== base + p.path,
    )
    .map((p) => `${p.path} → ${p.canonical || "нет"}`),
);
sec(
  "Мало текста (<150 слов)",
  html.filter((p) => p.words < 150).map((p) => `${p.path}: ${p.words}`),
);
sec(
  "Картинки без alt",
  html.filter((p) => p.imgsNoAlt).map((p) => `${p.path}: ${p.imgsNoAlt} из ${p.imgs}`),
);
sec(
  "Картинки без width/height (сдвиг вёрстки)",
  html.filter((p) => p.imgsNoSize).map((p) => `${p.path}: ${p.imgsNoSize} из ${p.imgs}`),
);
sec(
  "Смешанный контент http://",
  html.filter((p) => p.mixed.length).map((p) => `${p.path}: ${p.mixed.slice(0, 3).join(", ")}`),
);
sec(
  "target=_blank без rel=noopener",
  html.filter((p) => p.blankNoRel).map((p) => `${p.path}: ${p.blankNoRel}`),
);
sec(
  "Нет og:image",
  html.filter((p) => !p.ogImage).map((p) => p.path),
);
sec(
  "Нет lang/viewport",
  html.filter((p) => !p.lang || !p.viewport).map((p) => p.path),
);
sec(
  "Микроразметка JSON-LD с ошибкой",
  html.filter((p) => p.ld.includes("INVALID")).map((p) => p.path),
);
sec(
  "Медленные страницы (>1.5 с)",
  list.filter((p) => p.ms > 1500).map((p) => `${p.path}: ${p.ms} мс`),
);
sec(
  "Тяжёлые страницы (>300 КБ HTML)",
  html.filter((p) => p.len > 300000).map((p) => `${p.path}: ${Math.round(p.len / 1024)} КБ`),
);
sec(
  "Ресурсы без кеширования",
  Object.entries(resStatus)
    .filter(
      ([k, v]) =>
        v.status === 200 && k.startsWith("/assets/") && !/max-age=\d{5,}/.test(v.cache ?? ""),
    )
    .map(([k, v]) => `${k}: ${v.cache}`),
);
sec(
  "Крупные ресурсы (>400 КБ)",
  Object.entries(resStatus)
    .filter(([, v]) => v.len > 400000)
    .map(([k, v]) => `${k}: ${Math.round(v.len / 1024)} КБ`),
);
out.push("\n## Редиректы и 404");
for (const [k, v] of Object.entries(extra))
  out.push(
    `- ${k} → ${v.status}${v.loc ? " " + v.loc : ""}${v.robots?.length ? " robots=" + v.robots.join(",") : ""}`,
  );
out.push("\n## Микроразметка по типам");
const ldc = {};
for (const p of html) for (const t of p.ld) ldc[t] = (ldc[t] ?? 0) + 1;
out.push("- " + JSON.stringify(ldc));
out.push("\n## Все страницы");
for (const p of html)
  out.push(`- ${p.path} | ${p.status} | ${p.ms}мс | слов ${p.words} | ${p.title}`);
console.log(out.join("\n"));
