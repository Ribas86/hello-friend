import { RichText } from "@/components/site/RichText";
import { useSite } from "@/lib/use-site";
import { legal, region } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { PageHero, Section, ContactNotice, seo } from "@/components/site/blocks";

export const Route = createFileRoute("/contacts")({
  head: () =>
    seo(
      "Контакты и реквизиты",
      "Контакты ООО «Центр «Квэлити»»: консультация, расчёт стоимости, обследование объекта и договор обслуживания.",
      { geo: true },
    ),
  component: Page,
});

function Page() {
  const { company } = useSite();
  return (
    <>
      <PageHero
        eyebrow="Контакты"
        title="Контакты и реквизиты"
        lead={
          company.phone
            ? "Позвоните или напишите — ответим на вопросы и договоримся об обследовании объекта. Предварительную стоимость можно узнать в калькуляторе."
            : "Контактные данные компании будут опубликованы здесь. Предварительную стоимость можно узнать в калькуляторе."
        }
      />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div className="rounded-xl border bg-card p-6 shadow-card space-y-3 text-sm">
            <p>
              <span className="text-muted-foreground">Регион работы: </span>
              {region.full}
            </p>
            <p>
              <span className="text-muted-foreground">Телефон: </span>
              {company.phone ? (
                <a
                  href={`tel:${company.phone.replace(/[^+\d]/g, "")}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {company.phone}
                </a>
              ) : (
                "будет добавлен"
              )}
            </p>
            <p>
              <span className="text-muted-foreground">Email: </span>
              {company.email ? (
                <a
                  href={`mailto:${company.email}`}
                  className="inline-flex items-center gap-1.5 align-middle text-primary hover:underline"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {company.email}
                </a>
              ) : (
                "будет добавлен"
              )}
            </p>
            {company.workHours && (
              <p>
                <span className="text-muted-foreground">Часы работы: </span>
                {company.workHours}
              </p>
            )}
            <p>
              <span className="text-muted-foreground">Адрес: </span>
              {company.address ?? "будет добавлен"}
            </p>
          </div>
          <ContactNotice />
          <div className="rounded-xl border bg-card p-6 shadow-card text-sm lg:col-start-1">
            <h2 className="mb-3 text-base font-semibold">Реквизиты</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="text-muted-foreground">Организация</dt>
              <dd>{legal.fullName}</dd>
              <dt className="text-muted-foreground">ИНН</dt>
              <dd>{legal.inn}</dd>
              <dt className="text-muted-foreground">КПП</dt>
              <dd>{legal.kpp}</dd>
              <dt className="text-muted-foreground">ОГРН</dt>
              <dd>{legal.ogrn}</dd>
              <dt className="text-muted-foreground">Юр. адрес</dt>
              <dd>{legal.address}</dd>
            </dl>
          </div>
        </div>
      </Section>
      <Section>
        <div className="max-w-3xl">
          <h2 className="text-2xl sm:text-3xl">Как мы работаем с обращениями</h2>
          <RichText text={CONTACTS_TEXT} className="mt-4 text-[17px] leading-relaxed" />
        </div>
      </Section>
    </>
  );
}

const CONTACTS_TEXT = `Позвоните или напишите на почту в рабочее время: понедельник — пятница, с 9:00 до 18:00. Мы работаем в Москве и Московской области.

Расскажите, что за объект и какая задача: склад, офис, жилой комплекс или частный дом; нужна новая система, расширение существующей или обслуживание. Мы ответим на вопросы и подскажем, с чего начать.

Если нужен точный расчёт, договоримся об [обследовании объекта](/services/obsledovanie). Инженер приедет, осмотрит объект и оценит существующие линии и оборудование. После этого мы подготовим техническое решение и смету.

Предварительную стоимость можно узнать заранее в [калькуляторе](/calculator) — без регистрации и отправки данных.

Для постоянного обслуживания систем заключаем [договор](/maintenance) на согласованных условиях.`;
