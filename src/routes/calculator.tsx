import { RichText } from "@/components/site/RichText";
import { createFileRoute } from "@tanstack/react-router";
import { reachGoal } from "@/lib/metrika";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Info } from "lucide-react";
import { PageHero, Section, seo, ContactNotice } from "@/components/site/blocks";
import { calculateEstimate, getCalculator } from "@/lib/calc.functions";
import { visibleQuestions, type Answers, type CalcResult, type Question } from "@/lib/calc-engine";

export const Route = createFileRoute("/calculator")({
  loader: () => getCalculator(),
  head: () =>
    seo(
      "Калькулятор стоимости систем безопасности",
      "Предварительный расчёт стоимости систем безопасности: ответьте на несколько вопросов об объекте.",
      { geo: true },
    ),
  component: Page,
});

const rub = (n: number) => `${n.toLocaleString("ru-RU")} ₽`;

function Page() {
  const { ready, scenarios, disclaimer } = Route.useLoaderData();
  const [scenarioId, setScenarioId] = useState<number | null>(
    scenarios.length === 1 ? (scenarios[0]?.id ?? null) : null,
  );
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<CalcResult | null>(null);
  const [busy, setBusy] = useState(false);

  const scenario = scenarios.find((s) => s.id === scenarioId);
  const questions = scenario ? visibleQuestions(scenario, answers) : [];
  const q = questions[step];
  const last = step >= questions.length - 1;

  const reset = () => {
    setAnswers({});
    setStep(0);
    setResult(null);
    if (scenarios.length > 1) setScenarioId(null);
  };
  const set = (id: number, v: Answers[number]) => setAnswers((a) => ({ ...a, [id]: v }));
  const answered = (x: Question) => {
    const a = answers[x.id];
    return x.kind === "number"
      ? typeof a === "number"
      : x.kind === "yesno"
        ? typeof a === "boolean"
        : x.kind === "multi"
          ? Array.isArray(a) && a.length > 0
          : typeof a === "number";
  };
  const canNext = q ? !q.required || answered(q) : false;

  // При смене шага экран подстраивается к началу калькулятора, если он ушёл из виду
  const boxRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const el = boxRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 60 || top > window.innerHeight * 0.4)
      el.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
  }, [step, scenarioId, result]);

  const finish = async () => {
    if (!scenario) return;
    setBusy(true);
    try {
      const r = await calculateEstimate({ data: { scenarioId: scenario.id, answers } });
      setResult(r);
      if (r.ok) reachGoal("calc_result", { scenario: scenario.id });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Калькулятор"
        title="Калькулятор стоимости систем безопасности"
        lead="Ответьте на несколько вопросов об объекте. Расчёт предварительный: регистрация и отправка данных не нужны."
        compact
      />
      <section className="mx-auto max-w-7xl px-5 py-6 lg:px-8 lg:py-12">
        <div ref={boxRef} className="mx-auto max-w-4xl scroll-mt-24">
          {!ready ? (
            <div className="flex gap-3 rounded-xl border bg-card p-6 text-sm shadow-card">
              <Info className="h-5 w-5 shrink-0 text-primary" />
              <p>
                Цены на оборудование и работы ещё не внесены компанией, поэтому автоматический
                расчёт пока недоступен. Как только цены будут внесены, расчёт появится здесь
                автоматически.
              </p>
            </div>
          ) : result?.ok ? (
            <div className="surface-ink rounded-2xl p-8 sm:p-10">
              <p className="eyebrow">Предварительная стоимость</p>
              <p className="mt-4 font-display text-3xl sm:text-4xl">
                от {rub(result.min)} до {rub(result.max)}
              </p>
              <p className="mt-6 text-sm text-ink-muted">{disclaimer}</p>
              <button className="btn btn-ghost-ink glass-btn-lg mt-8" onClick={reset}>
                Рассчитать заново
              </button>
            </div>
          ) : result ? (
            <div className="rounded-xl border bg-card p-6 shadow-card">
              <p>
                Для этого сочетания ответов расчёт сделать не удалось. Попробуйте изменить ответы.
              </p>
              <button className="btn btn-outline mt-4" onClick={reset}>
                Начать заново
              </button>
            </div>
          ) : !scenario ? (
            <div>
              <h2 className="font-sans text-lg font-semibold lg:text-xl">Что нужно рассчитать?</h2>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:mt-5 lg:grid-cols-3 lg:gap-3">
                {scenarios.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setScenarioId(s.id)}
                    className="rounded-xl border bg-card px-4 py-3 text-left shadow-card transition hover:border-primary lg:p-5"
                  >
                    <span className="font-semibold">{s.title}</span>
                    {s.description && (
                      <span className="mt-0.5 hidden text-[13px] sm:block leading-snug text-muted-foreground lg:mt-1 lg:text-sm">
                        {s.description}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : q ? (
            <div>
              <div className="mb-4 lg:mb-6">
                <p className="text-sm text-muted-foreground">
                  Шаг {step + 1} из {questions.length}
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${((step + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>
              <h2 className="font-sans text-lg font-semibold lg:text-xl">{q.text}</h2>
              <div className="mt-4 grid gap-2 lg:mt-5 lg:grid-cols-2 lg:gap-3">
                {q.kind === "number" && (
                  <div className="flex items-center gap-3 lg:col-span-2">
                    <input
                      className="field max-w-48"
                      inputMode="numeric"
                      maxLength={7}
                      value={typeof answers[q.id] === "number" ? String(answers[q.id]) : ""}
                      onChange={(e) => {
                        const d = e.target.value.replace(/\D/g, "");
                        setAnswers((a) => {
                          const next = { ...a };
                          if (d === "") delete next[q.id];
                          else next[q.id] = Number(d);
                          return next;
                        });
                      }}
                    />
                    {q.unit && <span className="text-muted-foreground">{q.unit}</span>}
                  </div>
                )}
                {q.kind === "yesno" &&
                  [true, false].map((v) => (
                    <Choice key={String(v)} on={answers[q.id] === v} onClick={() => set(q.id, v)}>
                      {v ? "Да" : "Нет"}
                    </Choice>
                  ))}
                {q.kind === "single" &&
                  q.options.map((o) => (
                    <Choice key={o.id} on={answers[q.id] === o.id} onClick={() => set(q.id, o.id)}>
                      {o.label}
                    </Choice>
                  ))}
                {q.kind === "multi" &&
                  q.options.map((o) => {
                    const cur = Array.isArray(answers[q.id]) ? (answers[q.id] as number[]) : [];
                    const on = cur.includes(o.id);
                    return (
                      <Choice
                        key={o.id}
                        on={on}
                        onClick={() =>
                          set(q.id, on ? cur.filter((x) => x !== o.id) : [...cur, o.id])
                        }
                      >
                        {o.label}
                      </Choice>
                    );
                  })}
              </div>
              {/* телефон: кнопки закреплены внизу экрана, пока виден калькулятор */}
              <div className="sticky bottom-0 z-30 -mx-5 mt-5 flex gap-3 border-t bg-background/95 px-5 py-3 backdrop-blur lg:static lg:mx-0 lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
                <button
                  className="btn btn-outline"
                  disabled={step === 0 && scenarios.length <= 1}
                  onClick={() => (step === 0 ? reset() : setStep(step - 1))}
                >
                  <ArrowLeft className="h-4 w-4" /> Назад
                </button>
                <button
                  className="btn btn-primary"
                  disabled={!canNext || busy}
                  onClick={() => (last ? finish() : setStep(step + 1))}
                >
                  {last ? "Рассчитать" : "Далее"} <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <p>В этом расчёте пока нет вопросов.</p>
          )}
        </div>
      </section>
      <Section>
        <div className="max-w-3xl">
          <h2 className="text-2xl sm:text-3xl">Как работает калькулятор</h2>
          <RichText text={CALC_TEXT} className="mt-4 text-[17px] leading-relaxed" />
        </div>
      </Section>
      <Section id="contacts" eyebrow="Контакты" title="Связаться с нами">
        <div className="max-w-3xl">
          <ContactNotice withCalculator={false} />
        </div>
      </Section>
    </>
  );
}

function Choice({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition lg:px-5 lg:py-4 ${on ? "border-primary bg-primary/10" : "bg-card hover:border-primary"}`}
    >
      {children}
      {on && <Check className="h-5 w-5 text-primary" />}
    </button>
  );
}

const CALC_TEXT = `Калькулятор считает предварительную стоимость работ по пяти видам систем:

- [видеонаблюдение](/directions/videonablyudenie) — монтаж и настройка камер, регистратора, кабеля и сетевого оборудования;
- [СКУД](/directions/skud) на двери и проходы — замки, контроллеры, считыватели, турникеты и настройка доступа;
- [шлагбаум](/services/shlagbaumy) — монтаж под ключ, фотоэлементы, считыватели и кабель;
- охранная сигнализация — прибор, проводные и радиоканальные датчики, охрана периметра;
- видеодомофон — комплект видеодомофона, электрозамок, доводчик и кнопка выхода.

Выберите систему и ответьте на вопросы об объекте. Калькулятор покажет диапазон «от — до» по ценам из нашего [прайса](/prices). Регистрация и отправка данных не нужны.

Что важно знать о расчёте:

- указана стоимость работ с НДС 5\u00a0%, оборудование и материалы — по запросу;
- уличные работы при температуре ниже 0 °C или выше 30 °C дороже на 20\u00a0%;
- расчёт предварительный и не является офертой.

Итоговую стоимость мы назовём после [осмотра объекта](/services/obsledovanie): на месте видно, сколько нужно кабеля, где ставить оборудование и какие линии уже есть.`;
