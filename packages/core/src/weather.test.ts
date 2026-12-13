import { expect, test } from "vite-plus/test";
import { translator } from "./i18n.ts";
import { imperial, metric } from "./units.ts";
import {
  deviceLocation,
  fetchDayWeather,
  fetchWeather,
  isWeatherSnapshot,
  parseForecast,
  parseGeocoding,
  searchCities,
  weatherConditionOf,
  weatherCue,
  weatherCueText,
  weatherDue,
  weatherSummaryLine,
  weatherToSave,
  type WeatherSnapshot,
} from "./weather.ts";

test("weatherConditionOf maps WMO codes to conditions", () => {
  expect(weatherConditionOf(0)).toBe("clear");
  expect(weatherConditionOf(2)).toBe("partlyCloudy");
  expect(weatherConditionOf(3)).toBe("cloudy");
  expect(weatherConditionOf(45)).toBe("fog");
  expect(weatherConditionOf(61)).toBe("rain");
  expect(weatherConditionOf(73)).toBe("snow");
  expect(weatherConditionOf(95)).toBe("storm");
});

test("parseGeocoding extracts deduplicated locations and ignores malformed entries", () => {
  const got = parseGeocoding({
    results: [
      {
        name: "Vienna",
        admin1: "Vienna",
        country: "Austria",
        latitude: 48.2082,
        longitude: 16.3738,
      },
      {
        name: "Vienna",
        admin1: "Vienna",
        country: "Austria",
        latitude: 48.2082,
        longitude: 16.3738,
      },
      { name: "Graz", admin1: "Styria", country: "Austria", latitude: 47.0707, longitude: 15.4395 },
      { name: "", latitude: 10, longitude: 10 },
    ],
  });
  expect(got).toEqual([
    { name: "Vienna, Austria", lat: 48.21, lon: 16.37 },
    { name: "Graz, Styria, Austria", lat: 47.07, lon: 15.44 },
  ]);
  expect(parseGeocoding(null)).toEqual([]);
});

const forecast = {
  current: { temperature_2m: 9.4, weather_code: 61 },
  daily: {
    weather_code: [61, 0],
    temperature_2m_max: [11.2, 16.5],
    temperature_2m_min: [5.1, 7.3],
    precipitation_sum: [6.4, 0],
    precipitation_probability_max: [80, 10],
  },
};

test("parseForecast parses Open-Meteo current + 2-day forecast and weatherCue picks the right advice", () => {
  const loc = { name: "Vienna, Austria", lat: 48.21, lon: 16.37 };
  const snap = parseForecast(forecast, loc, "2026-12-07", 1000);
  expect(snap).toEqual({
    day: "2026-12-07",
    fetchedAt: 1000,
    location: "Vienna, Austria",
    lat: 48.21,
    lon: 16.37,
    tempC: 9.4,
    highC: 11.2,
    lowC: 5.1,
    precipitationMm: 6.4,
    precipitationProb: 80,
    code: 61,
    condition: "rain",
    tomorrow: { highC: 16.5, lowC: 7.3, precipitationProb: 10, condition: "clear" },
  });
  expect(weatherCue(snap!)).toBe("rainIndoor");
  const t = translator("en");
  expect(weatherCueText(t, "rainIndoor")).toContain("indoor");
  expect(weatherSummaryLine(t, "en", metric, snap!)).toBe("9 °C (5–11 °C) · Rain");
  expect(weatherSummaryLine(t, "en", imperial, snap!)).toBe("49 °F (41–52 °F) · Rain");

  const base: WeatherSnapshot = { ...snap!, precipitationProb: 10, precipitationMm: 0 };
  expect(weatherCue({ ...base, tempC: 30, highC: 32, condition: "clear" })).toBe("hotHydrate");
  expect(weatherCue({ ...base, tempC: 8, highC: 10, condition: "cloudy" })).toBe("greyWarm");
  expect(weatherCue({ ...base, tempC: 19, highC: 22, condition: "clear" })).toBe("niceWalk");
  expect(
    parseForecast(forecast, deviceLocation(48.2149, 16.3712), "2026-12-07", 1000),
  ).not.toHaveProperty("location");
  expect(isWeatherSnapshot(snap)).toBe(true);
  expect(isWeatherSnapshot({ ...snap, condition: "hail" })).toBe(false);
  expect(isWeatherSnapshot({ ...snap, location: undefined })).toBe(true);
});

const at = (h: number, m: number, d = 7) => new Date(2026, 11, d, h, m);

test("weatherDue fetches on a new device day, a moved location or after 30 min", () => {
  const loc = { name: "Vienna, Austria", lat: 48.21, lon: 16.37 };
  const fetchedAt = at(10, 0).getTime();
  const snap = { ...parseForecast(forecast, loc, "2026-12-07", fetchedAt)! };
  expect(weatherDue(null, at(10, 0), loc)).toBe(true);
  expect(weatherDue(snap, at(10, 29), loc)).toBe(false);
  expect(weatherDue(snap, at(10, 30), loc)).toBe(true);
  expect(weatherDue(snap, at(0, 1, 8), loc)).toBe(true);
  expect(weatherDue(snap, at(10, 1), { ...loc, lat: 50 })).toBe(true);
  expect(weatherDue(snap, at(10, 1), deviceLocation(48.2149, 16.3712))).toBe(false);
});

const urls: string[] = [];
const okFetch: typeof fetch = async (input) => {
  if (typeof input === "string") urls.push(input);
  return new Response(
    JSON.stringify(
      typeof input === "string" && input.includes("geocoding")
        ? { results: [{ name: "Berlin", country: "Germany", latitude: 52.52, longitude: 13.4 }] }
        : {
            current: { temperature_2m: 20, weather_code: 0 },
            daily: {
              weather_code: [0],
              temperature_2m_max: [23],
              temperature_2m_min: [12],
              precipitation_sum: [0],
              precipitation_probability_max: [5],
            },
          },
    ),
    { status: 200 },
  );
};

const failFetch: typeof fetch = async () => new Response("", { status: 500 });

test("searchCities and fetchWeather handle Open-Meteo responses and failures cleanly", async () => {
  const cities = await searchCities("Berlin", "en", okFetch);
  expect(cities).toEqual([{ name: "Berlin, Germany", lat: 52.52, lon: 13.4 }]);
  const weather = await fetchWeather(cities[0]!, "2026-12-07", 5000, okFetch, "Europe/Vienna");
  expect(weather?.condition).toBe("clear");
  expect(urls.at(-1)).toContain("timezone=Europe%2FVienna");
  expect(await searchCities("a", "en", okFetch)).toEqual([]);
  expect(await fetchWeather(cities[0]!, "2026-12-07", 5000, failFetch)).toBeUndefined();
});

test("today's weather is saved as the day's doc only when it changed", () => {
  const snap = parseForecast(
    forecast,
    { name: "Vienna, Austria", lat: 48.21, lon: 16.37 },
    "2026-12-07",
    1,
  );
  const saved = weatherToSave([], snap!);
  expect(saved).toEqual({
    kind: "weather",
    day: "2026-12-07",
    location: "Vienna, Austria",
    highC: 11.2,
    lowC: 5.1,
    precipitationMm: 6.4,
    condition: snap?.condition,
  });
  const docs = [{ id: "weather:2026-12-07", updatedAt: 1, data: saved! }];
  expect(weatherToSave(docs, { ...snap!, fetchedAt: 2, tempC: 3 })).toBeUndefined();
  expect(weatherToSave(docs, { ...snap!, highC: 12 })?.highC).toBe(12);
});

const asked: string[] = [];
const day =
  (json: object): typeof fetch =>
  async (input) => {
    if (typeof input === "string") asked.push(input);
    return new Response(JSON.stringify(json));
  };
const daily = (time: string) => ({
  daily: {
    time: [time],
    weather_code: [71],
    temperature_2m_max: [1.26],
    temperature_2m_min: [-3.04],
    precipitation_sum: [4],
  },
});

test("a past day's weather comes from the forecast API for 90 days, then from the archive", async () => {
  const place = { lat: 48.21, lon: 16.37 };
  expect(
    await fetchDayWeather(place, "2026-11-01", "2026-12-13", day(daily("2026-11-01"))),
  ).toEqual({
    kind: "weather",
    day: "2026-11-01",
    highC: 1.3,
    lowC: -3,
    precipitationMm: 4,
    condition: "snow",
  });
  expect(asked.at(-1)).toMatch(
    /^https:\/\/api\.open-meteo\.com.*start_date=2026-11-01&end_date=2026-11-01/,
  );
  await fetchDayWeather(place, "2025-06-01", "2026-12-13", day(daily("2025-06-01")));
  expect(asked.at(-1)).toMatch(/^https:\/\/archive-api\.open-meteo\.com/);
  expect(
    await fetchDayWeather(place, "2025-06-01", "2026-12-13", day(daily("2025-06-02"))),
  ).toBeUndefined();
  expect(await fetchDayWeather(place, "2025-06-01", "2026-12-13", failFetch)).toBeUndefined();
});
