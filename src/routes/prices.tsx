import { useSite } from "@/lib/use-site";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Section, CtaBand, seo } from "@/components/site/blocks";
import { PriceTable } from "@/components/site/PriceTable";
import { partitionWorks, PRICE_NOTE } from "@/lib/prices";

export const Route = createFileRoute("/prices")({
  head: () =>
    seo(
      "Цены на монтаж систем безопасности",
      "Цены на монтаж и настройку видеонаблюдения, СКУД, шлагбаумов, охранной сигнализации и видеодомофонов в Москве и Московской области. Стоимость работ с НДС.",
      { geo: true },
    ),
  component: Page,
});

function Page() {
  const { services, directions } = useSite();
  const groups = directions
    .map((d) => ({
      d,
      items: services
        .filter((s) => s.direction === d.slug)
        .map((s) => ({ s, rows: partitionWorks(s.works).priced }))
        .filter((x) => x.rows.length > 0),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <PageHero eyebrow="Цены" title="Цены на работы" lead={PRICE_NOTE} compact>
        <Link to="/calculator" className="btn btn-primary">
          Рассчитать стоимость
        </Link>
      </PageHero>
      {groups.length > 1 && (
        <nav aria-label="Направления" className="mx-auto max-w-7xl px-5 pt-8 lg:px-8">
          <ul className="flex flex-wrap gap-2">
            {groups.map(({ d }) => (
              <li key={d.slug}>
                <a
                  href={`#${d.slug}`}
                  className="inline-block rounded-full border bg-card px-4 py-2 text-sm hover:border-primary"
                >
                  {d.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {groups.length === 0 ? (
        <Section>
          <p className="text-muted-foreground">Цены скоро появятся на сайте.</p>
        </Section>
      ) : (
        groups.map(({ d, items }) => (
          <Section key={d.slug} id={d.slug} title={d.title} compactLg>
            <div className="grid items-start gap-6 lg:grid-cols-2">
              {items.map(({ s, rows }) => (
                <div key={s.slug} className="rounded-xl border bg-card p-6 shadow-card">
                  <h3 className="font-sans text-lg font-semibold tracking-normal">
                    <Link
                      to="/services/$slug"
                      params={{ slug: s.slug }}
                      className="hover:text-primary"
                    >
                      {s.title}
                    </Link>
                  </h3>
                  <PriceTable rows={rows} className="mt-2 text-[15px]" />
                </div>
              ))}
            </div>
          </Section>
        ))
      )}
      <CtaBand
        title="Нужна точная смета?"
        text="Опишите объект и задачу: посчитаем стоимость работ и подберём оборудование."
      />
    </>
  );
}
