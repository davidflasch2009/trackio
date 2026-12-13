import { dayOf, shiftDay, type Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import type { Language, translator } from "./i18n.ts";
import { unitNumber, type Units } from "./units.ts";

type Translate = ReturnType<typeof translator>;

export type WeatherLocation = {
  name?: string | undefined;
  lat: number;
  lon: number;
};

const conditions = ["clear", "partlyCloudy", "cloudy", "fog", "rain", "snow", "storm"] as const;
export type WeatherCondition = (typeof conditions)[number];

export type WeatherTomorrow = {
  highC: number;
  lowC: number;
  precipitationProb: number;
  condition: WeatherCondition;
};

export type WeatherSnapshot = {
  day: string;
  fetchedAt: number;
  location?: string | undefined;
  lat: number;
  lon: number;
  tempC: number;
  highC: number;
  lowC: number;
  precipitationMm: number;
  precipitationProb: number;
  code: number;
  condition: WeatherCondition;
  tomorrow?: WeatherTomorrow | undefined;
};

export type WeatherCueKind = "hotHydrate" | "rainIndoor" | "greyWarm" | "niceWalk";

const weatherTtlMs = 30 * 60 * 1000;

export const weatherConditionOf = (code: number): WeatherCondition => {
  if (code === 0) return "clear";
  if (code === 1 || code === 2) return "partlyCloudy";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "rain";
};

const num = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const arrNum = (value: unknown, index: number) =>
  Array.isArray(value) ? num(value[index]) : undefined;

export const isWeatherSnapshot = (value: unknown): value is WeatherSnapshot => {
  if (typeof value !== "object" || value === null) return false;
  const v: Record<string, unknown> = { ...value };
  return (
    typeof v.day === "string" &&
    (v.location === undefined || typeof v.location === "string") &&
    num(v.fetchedAt) !== undefined &&
    num(v.lat) !== undefined &&
    num(v.lon) !== undefined &&
    num(v.tempC) !== undefined &&
    num(v.highC) !== undefined &&
    num(v.lowC) !== undefined &&
    conditions.some((c) => c === v.condition)
  );
};

export const weatherDue = (
  snapshot: WeatherSnapshot | null | undefined,
  now: Date,
  location: WeatherLocation,
) =>
  !snapshot ||
  snapshot.day !== dayOf(now) ||
  Math.abs(snapshot.lat - location.lat) >= 0.02 ||
  Math.abs(snapshot.lon - location.lon) >= 0.02 ||
  now.getTime() - snapshot.fetchedAt >= weatherTtlMs;

const coarse = (deg: number) => Math.round(deg * 100) / 100;

export const deviceLocation = (lat: number, lon: number): WeatherLocation => ({
  lat: coarse(lat),
  lon: coarse(lon),
});

export const placeName = (t: Translate, name: string | undefined) =>
  name ?? t("weather.currentLocation");

export const parseGeocoding = (json: unknown): WeatherLocation[] => {
  if (typeof json !== "object" || json === null || !("results" in json)) return [];
  const results = (json as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];
  const seen = new Set<string>();
  const out: WeatherLocation[] = [];
  for (const item of results) {
    if (typeof item !== "object" || item === null) continue;
    const v: Record<string, unknown> = { ...item };
    const city = typeof v.name === "string" ? v.name.trim() : "";
    const admin = typeof v.admin1 === "string" ? v.admin1.trim() : "";
    const country = typeof v.country === "string" ? v.country.trim() : "";
    const lat = num(v.latitude);
    const lon = num(v.longitude);
    if (!city || lat === undefined || lon === undefined) continue;
    const parts = [city, admin && admin !== city ? admin : "", country].filter(Boolean);
    const name = parts.join(", ");
    if (seen.has(name)) continue;
    seen.add(name);
    out.push({ name, lat: coarse(lat), lon: coarse(lon) });
  }
  return out;
};

export const parseForecast = (
  json: unknown,
  location: WeatherLocation,
  day: string,
  now: number,
): WeatherSnapshot | undefined => {
  if (typeof json !== "object" || json === null) return undefined;
  const root: Record<string, unknown> = { ...json };
  const current =
    typeof root.current === "object" && root.current !== null
      ? ({ ...root.current } as Record<string, unknown>)
      : undefined;
  const daily =
    typeof root.daily === "object" && root.daily !== null
      ? ({ ...root.daily } as Record<string, unknown>)
      : undefined;
  if (!current || !daily) return undefined;
  const tempC = num(current.temperature_2m);
  const code = num(current.weather_code);
  const highC = arrNum(daily.temperature_2m_max, 0);
  const lowC = arrNum(daily.temperature_2m_min, 0);
  if (tempC === undefined || code === undefined || highC === undefined || lowC === undefined)
    return undefined;
  const precipitationMm = arrNum(daily.precipitation_sum, 0) ?? 0;
  const precipitationProb = arrNum(daily.precipitation_probability_max, 0) ?? 0;
  const tomHigh = arrNum(daily.temperature_2m_max, 1);
  const tomLow = arrNum(daily.temperature_2m_min, 1);
  const tomCode = arrNum(daily.weather_code, 1);
  const tomProb = arrNum(daily.precipitation_probability_max, 1) ?? 0;
  const tomorrow: WeatherTomorrow | undefined =
    tomHigh !== undefined && tomLow !== undefined && tomCode !== undefined
      ? {
          highC: Math.round(tomHigh * 10) / 10,
          lowC: Math.round(tomLow * 10) / 10,
          precipitationProb: Math.round(tomProb),
          condition: weatherConditionOf(tomCode),
        }
      : undefined;
  return {
    day,
    fetchedAt: now,
    ...(location.name && { location: location.name }),
    lat: location.lat,
    lon: location.lon,
    tempC: Math.round(tempC * 10) / 10,
    highC: Math.round(highC * 10) / 10,
    lowC: Math.round(lowC * 10) / 10,
    precipitationMm: Math.round(precipitationMm * 10) / 10,
    precipitationProb: Math.round(precipitationProb),
    code,
    condition: weatherConditionOf(code),
    ...(tomorrow && { tomorrow }),
  };
};

export const weatherCue = (w: WeatherSnapshot): WeatherCueKind | undefined => {
  if (w.highC >= 28 || w.tempC >= 27) return "hotHydrate";
  if (
    w.condition === "rain" ||
    w.condition === "storm" ||
    w.condition === "snow" ||
    w.precipitationProb >= 60
  )
    return "rainIndoor";
  if (w.condition === "cloudy" || w.condition === "fog") return "greyWarm";
  if ((w.condition === "clear" || w.condition === "partlyCloudy") && w.highC >= 12)
    return "niceWalk";
  return undefined;
};

export const weatherCueText = (t: Translate, cue: WeatherCueKind): string =>
  t(`weather.cue.${cue}`);

export const weatherSummaryLine = (
  t: Translate,
  language: Language,
  units: Units,
  w: WeatherSnapshot,
): string => {
  const degrees = (c: number) =>
    unitNumber(language, units, "temperature", c, { maximumFractionDigits: 0 });
  return t("weather.line", {
    temp: degrees(w.tempC),
    low: degrees(w.lowC),
    high: degrees(w.highC),
    unit: units.temperature,
    condition: t(`weather.cond.${w.condition}`),
  });
};

export const searchCities = async (
  query: string,
  language: Language,
  fetcher: typeof fetch = fetch,
): Promise<WeatherLocation[]> => {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=${language}&format=json`;
  const res = await fetcher(url);
  if (!res.ok) return [];
  return parseGeocoding(await res.json());
};

export const fetchWeather = async (
  location: WeatherLocation,
  day: string,
  now = Date.now(),
  fetcher: typeof fetch = fetch,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
): Promise<WeatherSnapshot | undefined> => {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&forecast_days=2&timezone=${encodeURIComponent(timeZone)}`;
  const res = await fetcher(url);
  if (!res.ok) return undefined;
  return parseForecast(await res.json(), location, day, now);
};

export type DayWeather = {
  kind: "weather";
  day: string;
  location?: string | undefined;
  highC: number;
  lowC: number;
  precipitationMm: number;
  condition: WeatherCondition;
};

export const weatherId = (day: string) => `weather:${day}`;

export const weatherOn = (docs: Doc<Data>[], day: string) =>
  docs.find(
    (doc): doc is Doc<DayWeather> => doc.id === weatherId(day) && doc.data.kind === "weather",
  )?.data;

const dayWeather = (
  day: string,
  location: string | undefined,
  highC: number,
  lowC: number,
  precipitationMm: number,
  condition: WeatherCondition,
): DayWeather => ({
  kind: "weather",
  day,
  ...(location && { location }),
  highC: Math.round(highC * 10) / 10,
  lowC: Math.round(lowC * 10) / 10,
  precipitationMm: Math.round(precipitationMm * 10) / 10,
  condition,
});

export const weatherToSave = (docs: Doc<Data>[], s: WeatherSnapshot) => {
  const next = dayWeather(s.day, s.location, s.highC, s.lowC, s.precipitationMm, s.condition);
  const saved = weatherOn(docs, s.day);
  const same =
    saved &&
    saved.location === next.location &&
    saved.highC === next.highC &&
    saved.lowC === next.lowC &&
    saved.precipitationMm === next.precipitationMm &&
    saved.condition === next.condition;
  return same ? undefined : next;
};

export const parseDayWeather = (json: unknown, day: string, location: WeatherLocation) => {
  if (typeof json !== "object" || json === null || !("daily" in json)) return undefined;
  const daily: Record<string, unknown> =
    typeof json.daily === "object" && json.daily !== null ? { ...json.daily } : {};
  const highC = arrNum(daily.temperature_2m_max, 0);
  const lowC = arrNum(daily.temperature_2m_min, 0);
  const code = arrNum(daily.weather_code, 0);
  const time = Array.isArray(daily.time) ? daily.time[0] : undefined;
  if (time !== day || highC === undefined || lowC === undefined || code === undefined)
    return undefined;
  const rain = arrNum(daily.precipitation_sum, 0) ?? 0;
  return dayWeather(day, location.name, highC, lowC, rain, weatherConditionOf(code));
};

export const recentDays = 90;

export const fetchDayWeather = async (
  location: WeatherLocation,
  day: string,
  today: string,
  fetcher: typeof fetch = fetch,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
) => {
  const api =
    day >= shiftDay(today, -recentDays)
      ? "api.open-meteo.com/v1/forecast"
      : "archive-api.open-meteo.com/v1/archive";
  const url = `https://${api}?latitude=${location.lat}&longitude=${location.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&start_date=${day}&end_date=${day}&timezone=${encodeURIComponent(timeZone)}`;
  const res = await fetcher(url);
  if (!res.ok) return undefined;
  return parseDayWeather(await res.json(), day, location);
};
