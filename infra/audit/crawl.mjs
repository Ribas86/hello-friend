// Обход сайта по sitemap и внутренним ссылкам: статус, время, мета-теги, заголовки, разметка, изображения.
// node infra/audit/crawl.mjs <base> <out.json> [hostHeader]
import { writeFileSync } from "node:fs";
const [base, out, hostHeader] = process.argv.slice(2);
const H = hostHeader ? { host: hostHeader } : {};
const seen = new Map();
const queue = ["/", "/sitemap.xml", "/robots.txt"];
const pick = (re, s) => (re.exec(s)?.[1] ?? "").trim();
const all = (re, s) => [...s.matchAll(re)].map((m) => m[1]);
const strip = (s) =>
  s
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;| /g, " ")
    .replace(/\s+/g, " ")
    .trim();
async function get(p) {
  const t = Date.now();
  try {
    const r = await fetch(base + p, {
      headers: { ...H, "user-agent": "Mozilla/5.0 (compatible; YandexBot/3.0)" },
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
    });
    const body = r.status < 300 ? await r.text() : "";
    return {
      status: r.status,
      ms: Date.now() - t,
      loc: r.headers.get("location"),
      type: r.headers.get("content-type"),
      xrobots: r.headers.get("x-robots-tag"),
      len: body.length,
      body,
      enc: r.headers.get("content-encoding"),
      cache: r.headers.get("cache-control"),
    };
  } catch (e) {
    return { status: 0, ms: Date.now() - t, err: String(e) };
  }
}
while (queue.length && seen.size < 400) {
  const p = queue.shift();
  if (seen.has(p)) continue;
  const r = await get(p);
  const { body = "", ...meta } = r;
  const rec = { path: p, ...meta };
  if (p === "/robots.txt") rec.text = body;
  if (p === "/sitemap.xml") {
    rec.urls = all(/<loc>([^<]+)<\/loc>/g, body);
    for (const u of rec.urls) {
      const q = new URL(u).pathname;
      if (!seen.has(q)) queue.push(q);
    }
  }
  if ((r.type ?? "").includes("text/html") && body) {
    const head = pick(/<head[^>]*>([\s\S]*?)<\/head>/i, body);
    const main = body.replace(
      /<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>|<nav[\s\S]*?<\/nav>/gi,
      " ",
    );
    Object.assign(rec, {
      title: pick(/<title[^>]*>([^<]*)<\/title>/i, head),
      description: pick(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i, head),
      robots: pick(/<meta[^>]+name="robots"[^>]+content="([^"]*)"/i, head),
      canonical: pick(/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i, head),
      ogImage: pick(/<meta[^>]+property="og:image"[^>]+content="([^"]*)"/i, head),
      h1: all(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, body).map(strip),
      h2: all(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, body).map(strip).length,
      ld: all(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi, body).flatMap(
        (j) => {
          try {
            const x = JSON.parse(j);
            return (Array.isArray(x) ? x : (x["@graph"] ?? [x])).map((y) => y["@type"]);
          } catch {
            return ["INVALID"];
          }
        },
      ),
      words: strip(main)
        .split(" ")
        .filter((w) => /[а-яё]/i.test(w)).length,
      imgs: all(/<img([^>]*)>/gi, body).length,
      imgsNoAlt: all(/<img([^>]*)>/gi, body).filter((a) => !/alt="[^"]+"/.test(a)).length,
      imgsNoSize: all(/<img([^>]*)>/gi, body).filter((a) => !/width=/.test(a)).length,
      scripts: all(/<script[^>]+src="([^"]+)"/gi, body).length,
      phone: /tel:/.test(body),
      email: /mailto:/.test(body),
      metrika: /mc\.yandex|ym\(/.test(body),
      internal: [...new Set(all(/href="(\/[^"#?]*)"/g, body))].filter(
        (h) =>
          !/\.(css|js|png|jpg|webp|svg|ico|xml|txt|woff2?)$/.test(h) &&
          !h.startsWith("/media") &&
          !h.startsWith("/assets") &&
          !h.startsWith("/_"),
      ),
    });
    for (const h of rec.internal) if (!seen.has(h) && !queue.includes(h)) queue.push(h);
  }
  seen.set(p, rec);
}
// проверки редиректов и 404
const extra = {};
for (const p of ["/Services", "/services/", "/no-such-page-xyz", "/?utm_source=x"]) {
  const { body, ...m } = await get(p);
  extra[p] = m;
}
writeFileSync(out, JSON.stringify({ base, pages: [...seen.values()], extra }, null, 1));
console.log("страниц:", seen.size);
