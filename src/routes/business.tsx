import { Clients } from "@/components/site/Clients";
import { useSite } from "@/lib/use-site";
import { createFileRoute, Link } from "@tanstack/react-router";
import { pics } from "@/lib/images";
import { businessObjects, stepPhases, steps } from "@/lib/site";
import { PageHero, Section, Steps, seo, ContactNotice } from "@/components/site/blocks";

export const Route = createFileRoute("/business")({
  head: () =>
    seo(
      "Системы безопасности для бизнеса",
      "Системы безопасности для предприятий, складов, магазинов, офисов и учреждений: проектирование, монтаж, обслуживание.",
      { geo: true },
    ),
  component: Page,
});

const businessServices = [
  "obsledovanie",
  "proektirovanie",
  "podbor-oborudovaniya",
  "postavka-oborudovaniya",
  "kabelnye-trassy",
  "ustanovka-kamer",
  "servery-arhiv",
  "udalennyj-dostup",
  "integraciya",
  "puskonaladka",
  "modernizaciya",
  "tehobsluzhivanie",
];

function Page() {
  const { services } = useSite();
  return (
    <>
      <PageHero
        eyebrow="Для бизнеса"
        title="Системы безопасности для предприятий и организаций"
        lead="Комплексный подход: от обследования объекта до регулярного обслуживания. Надёжная, управляемая система с контролем состояния оборудования — в том числе на нескольких объектах."
        image={pics.business}
        imageAlt="Камеры видеонаблюдения на складе с высокими стеллажами"
      >
        <a href="#contacts" className="btn btn-primary">
          Связаться с нами
        </a>
        <a href="#contacts" className="btn btn-ghost-ink glass-btn-lg">
          Узнать об обследовании
        </a>
      </PageHero>

      <Section eyebrow="Объекты" title="Задачи и решения по типам объектов">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {businessObjects.map((o) => (
            <div key={o.title} className="rounded-xl border bg-card p-6 shadow-card">
              <h3 className="text-lg">{o.title}</h3>
              <p className="mt-3 text-sm">
                <span className="font-semibold">Задачи: </span>
                <span className="text-muted-foreground">{o.tasks}</span>
              </p>
              <p className="mt-2 text-sm">
                <span className="font-semibold">Решение: </span>
                <span className="text-muted-foreground">{o.solution}</span>
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow="Услуги" title="Что мы делаем для бизнеса" dark>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {businessServices.map((slug) => {
            const s = services.find((x) => x.slug === slug)!;
            return (
              <Link
                key={slug}
                to="/services/$slug"
                params={{ slug }}
                className="tap-card-ink rounded-lg border border-ink-line bg-ink-raised p-5"
              >
                <p className="font-medium">{s.title}</p>
                <p className="mt-1 text-sm text-ink-muted">{s.short}</p>
              </Link>
            );
          })}
        </div>
      </Section>

      <Section eyebrow="Клиенты" title="С нами работают">
        <Clients />
      </Section>
      <Section eyebrow="Процесс" title="Комплексный подход">
        <Steps items={steps} phases={stepPhases} />
      </Section>

      <Section id="contacts" eyebrow="Контакты" title="Связаться с нами">
        <div className="max-w-3xl">
          <ContactNotice />
        </div>
      </Section>
    </>
  );
}
