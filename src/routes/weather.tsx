import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Gauge,
  Moon,
  Navigation,
  Sun,
  Sunrise,
  Thermometer,
  Umbrella,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { pageTitle } from "@/lib/utils";
import {
  MOSCOW,
  demoWeather,
  describe,
  fetchWeather,
  intensity,
  windDirName,
  skyGradient,
  type Scene,
  type Weather,
} from "@/lib/weather";
import { WeatherSky } from "@/components/site/WeatherSky";
import { WeatherFrog } from "@/components/site/WeatherFrog";

export const Route = createFileRoute("/weather")({
  head: () => ({
    meta: [
      { title: pageTitle("Погода в Москве") },
      { name: "description", content: "Погода в Москве сейчас, по часам и на неделю." },
      // Служебная страница: ссылка только в подвале, в поиск не отдаём
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: Page,
});

const ICONS: Record<Scene, [LucideIcon, LucideIcon]> = {
  clear: [Sun, Moon],
  partly: [CloudSun, CloudMoon],
  cloudy: [Cloud, Cloud],
  fog: [CloudFog, CloudFog],
  rain: [CloudRain, CloudRain],
  snow: [CloudSnow, CloudSnow],
  storm: [CloudLightning, CloudLightning],
};
const icon = (code: number, isDay: boolean) => ICONS[describe(code).scene][isDay ? 0 : 1];

const deg = (t: number) => `${Math.round(t)}°`;
const hhmm = (iso: string) => iso.slice(11, 16);
const DAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const dayName = (iso: string, i: number) =>
  i === 0 ? "Сегодня" : DAYS[new Date(`${iso}T12:00:00`).getDay()];

function Page() {
  const [data, setData] = useState<Weather | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const demo = new URLSearchParams(window.location.search).get("demo");
    if (demo) {
      setData(demoWeather(demo));
      return;
    }
    let alive = true;
    setError(false);
    const load = () =>
      fetchWeather()
        .then((w) => alive && setData(w))
        .catch(() => alive && setError(true));
    load();
    const timer = window.setInterval(load, 15 * 60 * 1000); // обновление каждые 15 минут
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [attempt]);

  const cur = data?.current;
  const { text, scene } = describe(cur?.code ?? 3);
  const isDay = cur?.isDay ?? true;
  const today = data?.daily[0];

  return (
    <section
      className="relative isolate min-h-[calc(100dvh-5rem)] overflow-hidden text-white xl:min-h-[calc(100dvh-7.25rem)]"
      style={{ background: skyGradient(scene, isDay) }}
    >
      <WeatherSky
        scene={scene}
        isDay={isDay}
        power={cur ? intensity(cur.code) : 0}
        wind={cur?.wind ?? 2}
      />
      <div className="relative mx-auto max-w-3xl px-5 pb-16 pt-10 lg:pt-14">
        <header className="text-center [text-shadow:0_1px_12px_rgba(0,0,0,0.25)]">
          <h1 className="font-display text-3xl font-medium">{MOSCOW.name}</h1>
          {cur ? (
            <>
              <p className="mt-1 font-display text-[6.5rem] font-extralight leading-none tracking-tight">
                {deg(cur.temp)}
              </p>
              <p className="mt-2 text-xl">{text}</p>
              {today && (
                <p className="mt-1 text-lg text-white/85">
                  Макс.: {deg(today.max)}, мин.: {deg(today.min)}
                </p>
              )}
            </>
          ) : (
            <p className="mt-8 text-lg text-white/85" aria-live="polite">
              {error ? "Не удалось загрузить погоду." : "Загружаем погоду…"}
            </p>
          )}
          {error && (
            <button
              className="mt-4 rounded-full bg-white/20 px-5 py-2 text-sm backdrop-blur hover:bg-white/30"
              onClick={() => setAttempt((a) => a + 1)}
            >
              Обновить
            </button>
          )}
        </header>

        {data && cur && (
          <div className="mt-10 space-y-4">
            <Glass
              title="Почасовой прогноз"
              icon={Thermometer}
              extra={<WeatherFrog scene={scene} isDay={isDay} temp={cur.temp} />}
            >
              <div className="-mx-1 flex gap-1 overflow-x-auto pb-1">
                {data.hourly.map((h, i) => {
                  const I = icon(h.code, h.isDay);
                  return (
                    <div key={h.time} className="flex min-w-14 flex-col items-center gap-2 py-1">
                      <span className="text-sm font-medium">
                        {i === 0 ? "Сейчас" : hhmm(h.time).slice(0, 2)}
                      </span>
                      <I className="h-6 w-6" strokeWidth={1.6} />
                      <span className="h-3.5 text-[11px] font-semibold text-sky-200">
                        {h.pop >= 20 ? `${h.pop}%` : ""}
                      </span>
                      <span className="text-lg font-medium">{deg(h.temp)}</span>
                    </div>
                  );
                })}
              </div>
            </Glass>

            <Glass title="Прогноз на 7 дней" icon={Sunrise}>
              <WeekList daily={data.daily} current={cur.temp} />
            </Glass>

            <div className="grid grid-cols-2 gap-4">
              <Tile icon={Thermometer} title="Ощущается как" value={deg(cur.feels)}>
                {cur.feels < cur.temp - 2
                  ? "Из-за ветра кажется холоднее."
                  : cur.feels > cur.temp + 2
                    ? "Из-за влажности кажется теплее."
                    : "Примерно как на термометре."}
              </Tile>
              <Tile icon={Wind} title="Ветер" value={`${Math.round(cur.wind)} м/с`}>
                <span className="inline-flex items-center gap-1.5">
                  <Navigation
                    className="h-4 w-4"
                    style={{ transform: `rotate(${cur.windDir + 180}deg)` }}
                    aria-hidden="true"
                  />
                  {windDirName(cur.windDir)}, порывы до {Math.round(cur.gusts)} м/с
                </span>
              </Tile>
              <Tile icon={Droplets} title="Влажность" value={`${cur.humidity}%`}>
                {cur.precip > 0 ? `Осадки: ${cur.precip} мм за час.` : "Осадков сейчас нет."}
              </Tile>
              <Tile icon={Gauge} title="Давление" value={`${cur.pressure}`}>
                мм рт. ст.{" "}
                {cur.pressure < 745 ? "Ниже нормы." : cur.pressure > 755 ? "Выше нормы." : "Норма."}
              </Tile>
              {today && (
                <Tile icon={Sunrise} title="Световой день" value={hhmm(today.sunrise)}>
                  Восход. Закат в {hhmm(today.sunset)}.
                </Tile>
              )}
              {today && (
                <Tile icon={Umbrella} title="Осадки сегодня" value={`${today.pop}%`}>
                  Вероятность в течение дня.
                </Tile>
              )}
            </div>

            <p className="pt-2 text-center text-xs text-white/70">
              Данные: Open-Meteo. Обновлено в {hhmm(cur.time)}, страница обновляется сама каждые 15
              минут.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function Glass({
  title,
  icon: I,
  children,
  extra,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div className="relative rounded-2xl border border-white/15 bg-white/10 p-4 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-xl">
      {extra}
      <p
        className={`mb-3 flex items-center gap-1.5 border-b border-white/15 pb-2 text-xs font-semibold text-white/70 ${extra ? "pl-[92px] sm:pl-[104px]" : ""}`}
      >
        <I className="h-3.5 w-3.5" aria-hidden="true" />
        {title}
      </p>
      {children}
    </div>
  );
}

function Tile({
  icon: I,
  title,
  value,
  children,
}: {
  icon: LucideIcon;
  title: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-40 flex-col rounded-2xl border border-white/15 bg-white/10 p-4 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-xl">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-white/70">
        <I className="h-3.5 w-3.5" aria-hidden="true" />
        {title}
      </p>
      <p className="mt-2 font-display text-3xl font-light">{value}</p>
      <p className="mt-auto pt-3 text-sm text-white/85">{children}</p>
    </div>
  );
}

/** Строки недели: полоса показывает размах температур дня на общей шкале недели. */
function WeekList({ daily, current }: { daily: Weather["daily"]; current: number }) {
  const lo = Math.min(...daily.map((d) => d.min));
  const hi = Math.max(...daily.map((d) => d.max));
  const span = Math.max(1, hi - lo);
  const pct = (t: number) => ((t - lo) / span) * 100;
  const color = (t: number) =>
    t <= -10
      ? "#7cc4ff"
      : t <= 0
        ? "#8fd8ff"
        : t <= 10
          ? "#9be7c4"
          : t <= 20
            ? "#ffd166"
            : "#ff9f43";
  return (
    <ul className="divide-y divide-white/15">
      {daily.map((d, i) => {
        const I = icon(d.code, true);
        return (
          <li
            key={d.date}
            className="grid grid-cols-[4.5rem_2.5rem_2.5rem_1fr_2.5rem] items-center gap-2 py-2.5"
          >
            <span className="font-medium">{dayName(d.date, i)}</span>
            <span className="flex flex-col items-center">
              <I className="h-6 w-6" strokeWidth={1.6} />
              {d.pop >= 20 && (
                <span className="text-[11px] font-semibold text-sky-200">{d.pop}%</span>
              )}
            </span>
            <span className="text-right text-white/70">{deg(d.min)}</span>
            <span className="relative h-1.5 rounded-full bg-black/20">
              <span
                className="absolute inset-y-0 rounded-full"
                style={{
                  left: `${pct(d.min)}%`,
                  right: `${100 - pct(d.max)}%`,
                  background: `linear-gradient(90deg, ${color(d.min)}, ${color(d.max)})`,
                }}
              />
              {i === 0 && (
                <span
                  className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/90 bg-transparent"
                  style={{ left: `${Math.min(100, Math.max(0, pct(current)))}%` }}
                  aria-hidden="true"
                />
              )}
            </span>
            <span className="text-right font-medium">{deg(d.max)}</span>
          </li>
        );
      })}
    </ul>
  );
}
