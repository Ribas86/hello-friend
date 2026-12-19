// Погода для страницы /weather. Данные — Open-Meteo (бесплатно, без ключа), запрос идёт из браузера посетителя.

export type Scene = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

export type Weather = {
  current: {
    time: string;
    temp: number;
    feels: number;
    code: number;
    isDay: boolean;
    wind: number;
    gusts: number;
    windDir: number;
    humidity: number;
    pressure: number; // мм рт. ст.
    precip: number;
  };
  hourly: { time: string; temp: number; code: number; isDay: boolean; pop: number }[];
  daily: {
    date: string;
    code: number;
    max: number;
    min: number;
    pop: number;
    sunrise: string;
    sunset: string;
  }[];
};

export const MOSCOW = { name: "Москва", lat: 55.7558, lon: 37.6173 };

/** Коды погоды WMO → описание и тип сцены. */
export function describe(code: number): { text: string; scene: Scene } {
  if (code === 0) return { text: "Ясно", scene: "clear" };
  if (code === 1) return { text: "Преимущественно ясно", scene: "partly" };
  if (code === 2) return { text: "Переменная облачность", scene: "partly" };
  if (code === 3) return { text: "Пасмурно", scene: "cloudy" };
  if (code === 45 || code === 48) return { text: "Туман", scene: "fog" };
  if (code >= 51 && code <= 57) return { text: "Морось", scene: "rain" };
  if (code === 61 || code === 80) return { text: "Небольшой дождь", scene: "rain" };
  if (code === 63 || code === 81) return { text: "Дождь", scene: "rain" };
  if (code === 65 || code === 82) return { text: "Сильный дождь", scene: "rain" };
  if (code === 66 || code === 67) return { text: "Ледяной дождь", scene: "rain" };
  if (code === 71 || code === 85) return { text: "Небольшой снег", scene: "snow" };
  if (code === 73) return { text: "Снег", scene: "snow" };
  if (code === 75 || code === 86) return { text: "Сильный снег", scene: "snow" };
  if (code === 77) return { text: "Снежная крупа", scene: "snow" };
  if (code >= 95) return { text: "Гроза", scene: "storm" };
  return { text: "Облачно", scene: "cloudy" };
}

/** Сила осадков 0–1 для анимации. */
export function intensity(code: number): number {
  if ([51, 56, 61, 71, 80, 85, 77].includes(code)) return 0.4;
  if ([53, 63, 73, 81, 66].includes(code)) return 0.7;
  if ([55, 57, 65, 75, 82, 86, 67, 95, 96, 99].includes(code)) return 1;
  return 0;
}

const WIND_DIRS = ["С", "СВ", "В", "ЮВ", "Ю", "ЮЗ", "З", "СЗ"];
export const windDirName = (deg: number) => WIND_DIRS[Math.round(deg / 45) % 8];

export async function fetchWeather(lat = MOSCOW.lat, lon = MOSCOW.lon): Promise<Weather> {
  const q = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current:
      "temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,wind_gusts_10m,wind_direction_10m,relative_humidity_2m,pressure_msl,precipitation",
    hourly: "temperature_2m,weather_code,is_day,precipitation_probability",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
    timezone: "Europe/Moscow",
    forecast_days: "7",
    wind_speed_unit: "ms",
  });
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
  const d = await r.json();
  const c = d.current;
  const now = c.time as string;
  const start = Math.max(
    0,
    (d.hourly.time as string[]).findIndex((t) => t >= now.slice(0, 13)),
  );
  return {
    current: {
      time: now,
      temp: c.temperature_2m,
      feels: c.apparent_temperature,
      code: c.weather_code,
      isDay: c.is_day === 1,
      wind: c.wind_speed_10m,
      gusts: c.wind_gusts_10m,
      windDir: c.wind_direction_10m,
      humidity: c.relative_humidity_2m,
      pressure: Math.round(c.pressure_msl * 0.750062),
      precip: c.precipitation,
    },
    hourly: (d.hourly.time as string[]).slice(start, start + 24).map((t, i) => ({
      time: t,
      temp: d.hourly.temperature_2m[start + i],
      code: d.hourly.weather_code[start + i],
      isDay: d.hourly.is_day[start + i] === 1,
      pop: d.hourly.precipitation_probability[start + i] ?? 0,
    })),
    daily: (d.daily.time as string[]).map((t, i) => ({
      date: t,
      code: d.daily.weather_code[i],
      max: d.daily.temperature_2m_max[i],
      min: d.daily.temperature_2m_min[i],
      pop: d.daily.precipitation_probability_max[i] ?? 0,
      sunrise: d.daily.sunrise[i],
      sunset: d.daily.sunset[i],
    })),
  };
}

/** Пример данных для просмотра сцен без сети: /weather?demo=snow (rain, storm, clear, cloudy, fog, night). */
export function demoWeather(kind: string): Weather {
  const codes: Record<string, number> = {
    snow: 73,
    rain: 63,
    storm: 95,
    clear: 0,
    hot: 0,
    night: 0,
    partly: 2,
    cloudy: 3,
    fog: 45,
  };
  const code = codes[kind] ?? 73;
  const isDay = kind !== "night";
  const base = kind === "snow" ? -6 : kind === "hot" ? 28 : kind === "clear" ? 18 : 6;
  const today = new Date();
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const hourly = Array.from({ length: 24 }, (_, i) => {
    const h = (today.getHours() + i) % 24;
    const t = new Date(today.getTime() + i * 3600e3);
    return {
      time: `${ymd(t)}T${String(h).padStart(2, "0")}:00`,
      temp: Math.round(base + 3 * Math.sin(((h - 9) / 24) * 2 * Math.PI)),
      code: i < 6 ? code : ([2, 3, code, 1][i % 4] ?? 3),
      isDay: h >= 8 && h < 17,
      pop:
        kind === "clear" || kind === "hot" || kind === "night"
          ? 0
          : i < 6
            ? 80
            : 20 + ((i * 13) % 50),
    };
  });
  const dcodes = [code, 3, 71, 2, 0, 63, 3];
  const daily = Array.from({ length: 7 }, (_, i) => {
    const t = new Date(today.getTime() + i * 86400e3);
    return {
      date: ymd(t),
      code: i === 0 ? code : (dcodes[i] ?? 3),
      max: base + 2 + ((i * 3) % 5),
      min: base - 4 - ((i * 2) % 4),
      pop: [80, 30, 60, 10, 0, 70, 20][i] ?? 0,
      sunrise: `${ymd(t)}T08:56`,
      sunset: `${ymd(t)}T15:57`,
    };
  });
  return {
    current: {
      time: hourly[0]!.time,
      temp: hourly[0]!.temp,
      feels: hourly[0]!.temp - 4,
      code,
      isDay,
      wind: kind === "storm" ? 11 : 5,
      gusts: kind === "storm" ? 18 : 9,
      windDir: 225,
      humidity: 86,
      pressure: 748,
      precip: 0.6,
    },
    hourly,
    daily,
  };
}

/** Градиент неба под погоду и время суток. */
export function skyGradient(scene: Scene, isDay: boolean): string {
  if (!isDay) {
    if (scene === "clear" || scene === "partly")
      return "linear-gradient(180deg,#0b1430 0%,#16244a 55%,#27345e 100%)";
    return "linear-gradient(180deg,#151b27 0%,#232b3a 60%,#323b4b 100%)";
  }
  switch (scene) {
    case "clear":
      return "linear-gradient(180deg,#2f7fd6 0%,#58a3e8 55%,#8cc3f0 100%)";
    case "partly":
      return "linear-gradient(180deg,#3b7cc4 0%,#6a9fd6 60%,#9cbfe0 100%)";
    case "cloudy":
      return "linear-gradient(180deg,#5d6d80 0%,#7d8b9b 60%,#9aa5b1 100%)";
    case "fog":
      return "linear-gradient(180deg,#8a939c 0%,#a6adb4 60%,#c0c5ca 100%)";
    case "rain":
      return "linear-gradient(180deg,#3e4c5e 0%,#56657a 60%,#6f7d90 100%)";
    case "snow":
      return "linear-gradient(180deg,#6a7d95 0%,#8d9db1 55%,#b5c1cf 100%)";
    case "storm":
      return "linear-gradient(180deg,#232a36 0%,#353e4d 60%,#4a5262 100%)";
  }
}
