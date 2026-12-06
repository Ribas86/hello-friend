import { createServerFn } from "@tanstack/react-start";

export type PrivateSolution = {
  title: string;
  summary: string;
  items: string[];
  priceFrom: number | null;
  scheme: string | null;
};
export type PrivateObject = {
  slug: string;
  title: string;
  cardTitle: string;
  short: string;
  intro: string;
  tasks: string[];
  faq: { q: string; a: string }[];
  seoTitle: string | null;
  seoDescription: string | null;
  solutions: PrivateSolution[];
};

type ObjRow = {
  id: number;
  slug: string;
  title: string;
  card_title: string | null;
  short: string | null;
  intro: string | null;
  tasks: string[] | null;
  faq: { question?: string; answer?: string }[] | null;
  seo_title: string | null;
  seo_description: string | null;
};
type SolRow = {
  object: number | null;
  title: string;
  summary: string | null;
  items: string[] | null;
  price_from: number | null;
  scheme: string | null;
};

const TTL_MS = Number(process.env["CMS_CACHE_SECONDS"] ?? 60) * 1000;
let cache: { at: number; data: PrivateObject[] } | undefined;

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${process.env["DIRECTUS_URL"]}${path}`, {
    headers: { authorization: `Bearer ${process.env["DIRECTUS_TOKEN"]}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`CMS ${path.split("?")[0]} -> ${res.status}`);
  return ((await res.json()) as { data: T }).data;
}

const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : [];

async function load(): Promise<PrivateObject[]> {
  if (!process.env["DIRECTUS_URL"] || !process.env["DIRECTUS_TOKEN"]) return [];
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;
  try {
    const pub = "filter[status][_eq]=published&sort=sort&limit=-1";
    const [objs, sols] = await Promise.all([
      get<ObjRow[]>(
        `/items/private_objects?${pub}&fields=id,slug,title,card_title,short,intro,tasks,faq,seo_title,seo_description`,
      ),
      get<SolRow[]>(
        `/items/private_solutions?${pub}&fields=object,title,summary,items,price_from,scheme`,
      ),
    ]);
    const data = objs.map((o): PrivateObject => ({
      slug: o.slug,
      title: o.title,
      cardTitle: o.card_title || o.title,
      short: o.short ?? "",
      intro: o.intro ?? "",
      tasks: list(o.tasks),
      faq: (o.faq ?? [])
        .filter((x) => x.question && x.answer)
        .map((x) => ({ q: String(x.question), a: String(x.answer) })),
      seoTitle: o.seo_title,
      seoDescription: o.seo_description,
      solutions: sols
        .filter((s) => s.object === o.id)
        .map((s) => ({
          title: s.title,
          summary: s.summary ?? "",
          items: list(s.items),
          priceFrom: s.price_from ?? null,
          scheme: s.scheme ?? null,
        })),
    }));
    cache = { at: Date.now(), data };
    return data;
  } catch (error) {
    // Раздел не критичен: до создания коллекций или при сбое страница «Частным клиентам» работает без него
    console.error("CMS (частным клиентам) недоступна:", error);
    return cache?.data ?? [];
  }
}

export const getPrivateObjects = createServerFn({ method: "GET" }).handler(async () => load());

export const getPrivateObject = createServerFn({ method: "GET" })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => (await load()).find((o) => o.slug === slug) ?? null);
