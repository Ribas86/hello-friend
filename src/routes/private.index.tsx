import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { getPrivateObjects } from "@/lib/private.functions";
import { Check } from "lucide-react";
import { pics } from "@/lib/images";
import { homeObjects } from "@/lib/site";
import { PageHero, Section, Steps, seo, ContactNotice } from "@/components/site/blocks";

export const Route = createFileRoute("/private/")({
  head: () =>
    seo(
      "Системы безопасности для частных клиентов",
      "Камеры для квартиры, частного дома, дачи и гаража с просмотром со смартфона. Подбор, установка и обслуживание.",
      { geo: true },
    ),
  loader: async () => ({ objects: await getPrivateObjects() }),
  component: Page,
});

const tasks = [
  "Наблюдение за входом и подъездом к дому",
  "Контроль двора и территории",
  "Наблюдение за гаражом",
  "Просмотр камер со смартфона",
  "Запись и хранение видео",
  "Камеры для помещений и улицы",
  "Обновление уже установленной системы",
];

function Page() {
  const { objects } = Route.useLoaderData();
  return (
    <>
      <PageHero
        eyebrow="Для частных клиентов"
        title="Системы безопасности для квартиры, дома, дачи и гаража"
        lead="Поможем выбрать камеры, установим и настроим просмотр со смартфона. Без лишних сложностей."
        image={pics.home}
        imageAlt="Камера видеонаблюдения над входом в частный дом вечером"
      >
        <Link to="/calculator" className="btn btn-primary">
          Рассчитать стоимость
        </Link>
        <a href="#contacts" className="btn btn-ghost-ink glass-btn-lg">
          Связаться с нами
        </a>
      </PageHero>

      <Section eyebrow="Для каких объектов" title="Подходит для">
        {objects.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {objects.map((o) => (
              <Link
                key={o.slug}
                to="/private/$slug"
                params={{ slug: o.slug }}
                className="tap-card group flex flex-col rounded-xl border bg-card p-6 shadow-card transition hover:border-primary"
              >
                <span className="font-semibold">{o.cardTitle}</span>
                {o.short && <span className="mt-2 text-sm text-muted-foreground">{o.short}</span>}
                <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium text-primary">
                  Варианты решения
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {homeObjects.map((o) => (
              <div key={o} className="rounded-xl border bg-card p-6 font-medium shadow-card">
                {o}
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section eyebrow="Задачи" title="Что можно решить" dark>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tasks.map((t) => (
            <li key={t} className="flex gap-3 rounded-lg border border-ink-line bg-ink-raised p-5">
              <Check className="h-5 w-5 shrink-0 text-primary" />
              {t}
            </li>
          ))}
        </ul>
      </Section>

      <Section eyebrow="Как это работает" title="Простой путь">
        <Steps
          items={[
            "Выбираете задачу",
            "Подбираем оборудование",
            "Предварительный расчёт",
            "Установка и настройка",
            "Обслуживание при необходимости",
          ]}
        />
      </Section>

      <Section id="contacts" eyebrow="Контакты" title="Связаться с нами">
        <div className="max-w-3xl">
          <ContactNotice />
        </div>
      </Section>
    </>
  );
}
