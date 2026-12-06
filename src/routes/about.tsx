import { Clients } from "@/components/site/Clients";
import { useSite } from "@/lib/use-site";
import { createFileRoute } from "@tanstack/react-router";
import { advantages } from "@/lib/site";
import { PageHero, Section, CtaBand, seo } from "@/components/site/blocks";

export const Route = createFileRoute("/about")({
  head: () =>
    seo(
      "О компании: монтаж и обслуживание систем безопасности",
      "ООО «Центр «Квэлити»» — проектирование, монтаж, модернизация и техническое обслуживание.",
    ),
  component: Page,
});

function Page() {
  const { company } = useSite();
  return (
    <>
      <PageHero
        eyebrow="О компании"
        title={`О компании «${company.short}»`}
        lead={`${company.years ? `${company.years} лет занимаемся` : "Занимаемся"} проектированием, поставкой оборудования, монтажом, настройкой, модернизацией и техническим обслуживанием систем безопасности.`}
      />
      <Section title="Наш подход">
        <p className="max-w-3xl text-lg text-muted-foreground">
          Для нас важна не только установка оборудования, но и работа системы после монтажа. Поэтому
          ключевое направление компании — постоянное техническое обслуживание. Мы работаем с
          объектами любого масштаба, с новыми и уже установленными системами.
        </p>
      </Section>
      <Section title="Преимущества" dark>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {advantages.map((a) => (
            <div key={a.title} className="rounded-lg border border-ink-line bg-ink-raised p-6">
              <h3 className="text-lg">{a.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{a.text}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section eyebrow="Клиенты" title="Постоянные клиенты">
        <Clients />
      </Section>
      <CtaBand title="Обсудим ваш объект" />
    </>
  );
}
