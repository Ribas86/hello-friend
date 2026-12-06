import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { getPrivateObject, getPrivateObjects } from "@/lib/private.functions";
import { PageHero, Section, Faq, seo, ContactNotice } from "@/components/site/blocks";
import { PRICE_NOTE } from "@/lib/prices";

export const Route = createFileRoute("/private/$slug")({
  loader: async ({ params }) => {
    const [object, all] = await Promise.all([
      getPrivateObject({ data: params.slug }),
      getPrivateObjects(),
    ]);
    if (!object) throw notFound();
    const cover = object.solutions.find((s) => s.scheme)?.scheme;
    return {
      object,
      others: all.filter((o) => o.slug !== object.slug),
      ...(cover ? { cover: `/media/${cover}` } : {}),
    };
  },
  head: ({ loaderData }) =>
    loaderData
      ? seo(
          loaderData.object.seoTitle || loaderData.object.title,
          loaderData.object.seoDescription || loaderData.object.intro,
          { geo: true },
        )
      : {},
  component: Page,
});

const NBSP = String.fromCharCode(160);
const rub = (n: number) => `${n.toLocaleString("ru-RU").replace(/\s/g, NBSP)}${NBSP}₽`;

function Page() {
  const { object: o, others } = Route.useLoaderData();
  return (
    <>
      <PageHero
        eyebrow="Частным клиентам"
        title={o.title}
        lead={o.intro}
        crumbs={[{ label: "Частным клиентам", href: "/private" }, { label: o.cardTitle }]}
      >
        <a href="#solutions" className="btn btn-primary">
          Варианты решения
        </a>
        <a href="#contacts" className="btn btn-ghost-ink glass-btn-lg">
          Связаться с нами
        </a>
      </PageHero>

      {o.tasks.length > 0 && (
        <Section eyebrow="Задачи" title="Что можно решить">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {o.tasks.map((t) => (
              <li key={t} className="flex gap-3 rounded-lg border bg-card p-4 shadow-card">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                {t}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {o.solutions.length > 0 && (
        <Section id="solutions" eyebrow="Решения" title="Варианты решения">
          <div className="space-y-14 lg:space-y-20">
            {o.solutions.map((s, i) => (
              <article key={s.title} className="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
                {s.scheme && (
                  <figure className="lg:col-span-7">
                    <img
                      src={`/media/${s.scheme}?w=1200`}
                      srcSet={`/media/${s.scheme}?w=768 768w, /media/${s.scheme}?w=1200 1200w, /media/${s.scheme}?w=1536 1536w`}
                      sizes="(min-width: 1024px) 58vw, 100vw"
                      alt={`Схема: ${s.title}`}
                      width={1536}
                      height={1024}
                      loading={i === 0 ? "eager" : "lazy"}
                      className="w-full rounded-2xl border bg-card shadow-card"
                    />
                  </figure>
                )}
                <div className={s.scheme ? "lg:col-span-5" : "lg:col-span-12"}>
                  <p className="eyebrow mb-2">Вариант {i + 1}</p>
                  <h3 className="text-2xl">{s.title}</h3>
                  {s.summary && <p className="mt-3 text-muted-foreground">{s.summary}</p>}
                  {s.items.length > 0 && (
                    <ul className="mt-5 space-y-2.5">
                      {s.items.map((it) => (
                        <li key={it} className="flex gap-2.5">
                          <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
                          {it}
                        </li>
                      ))}
                    </ul>
                  )}
                  {s.priceFrom ? (
                    <div className="mt-6 rounded-xl border bg-card p-5 shadow-card">
                      <p className="text-sm text-muted-foreground">Стоимость работ</p>
                      <p className="mt-1 font-display text-3xl font-bold">от {rub(s.priceFrom)}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Оборудование — по запросу. С НДС 5&nbsp;%.
                      </p>
                    </div>
                  ) : null}
                  <div className="mt-5 flex flex-wrap gap-3">
                    <a href="#contacts" className="btn btn-primary">
                      Обсудить этот вариант
                    </a>
                    <Link to="/calculator" className="btn btn-outline">
                      Рассчитать точнее
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-12 max-w-3xl text-sm text-muted-foreground">
            Схемы показывают типовую расстановку. {PRICE_NOTE} Все цены на работы —{" "}
            <Link to="/prices" className="text-primary hover:underline">
              на странице цен
            </Link>
            .
          </p>
        </Section>
      )}

      {o.faq.length > 0 && (
        <Section eyebrow="Вопросы" title="Частые вопросы">
          <div className="max-w-3xl">
            <Faq items={o.faq} />
          </div>
        </Section>
      )}

      {others.length > 0 && (
        <Section eyebrow="Другие объекты" title="Решения для других объектов">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((x) => (
              <Link
                key={x.slug}
                to="/private/$slug"
                params={{ slug: x.slug }}
                className="tap-card rounded-xl border bg-card p-6 shadow-card transition hover:border-primary"
              >
                <p className="font-semibold">{x.cardTitle}</p>
                {x.short && <p className="mt-2 text-sm text-muted-foreground">{x.short}</p>}
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Section id="contacts" eyebrow="Контакты" title="Связаться с нами">
        <div className="max-w-3xl">
          <ContactNotice />
        </div>
      </Section>
    </>
  );
}
