import Decimal from "decimal.js";
import { calculateDailyHdd, HDD_METHOD } from "./hdd";
import { getDaysInMonth } from "../../utils/calendar";

export const DAILY_FIELDS = {
  temperature_2m_mean: "°C",
  temperature_2m_min: "°C",
  temperature_2m_max: "°C",
  precipitation_sum: "mm",
  rain_sum: "mm",
  snowfall_sum: "cm",
  wind_speed_10m_max: "km/h",
  daylight_duration: "s",
} as const;
type Field = keyof typeof DAILY_FIELDS;
export type Daily = { date: string } & Record<Field, number | null>;
export const fields = Object.keys(DAILY_FIELDS) as Field[];
export const REGION = {
  code: "ERZURUM_CENTER",
  cityName: "Erzurum",
  latitude: 39.9,
  longitude: 41.27,
  timezone: "Europe/Istanbul",
};
export function localToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: REGION.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"].map((t) => parts.find((p) => p.type === t)!.value).join("-");
}
export function shiftDay(date: string, days: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function dayRange(start: string, end: string): string[] {
  const days: string[] = [];
  for (let d = start; d <= end; d = shiftDay(d, 1)) {
    if (days.length >= 31) throw new Error("WEATHER_RANGE_TOO_LONG");
    days.push(d);
  }
  return days;
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("WEATHER_INVALID_OBJECT");
  return value as Record<string, unknown>;
}
export function validateRegion(raw: unknown) {
  const o = object(raw);
  if (
    o.timezone !== REGION.timezone ||
    typeof o.latitude !== "number" ||
    typeof o.longitude !== "number" ||
    !Number.isFinite(o.latitude) ||
    !Number.isFinite(o.longitude) ||
    Math.abs(o.latitude - REGION.latitude) > 0.5 ||
    Math.abs(o.longitude - REGION.longitude) > 0.5
  )
    throw new Error("WEATHER_LOCATION_MISMATCH");
  return o;
}
function value(input: unknown, key: Field): number | null {
  if (input === null) return null;
  if (typeof input !== "number" || !Number.isFinite(input))
    throw new Error("WEATHER_INVALID_VALUE");
  const temp = key.startsWith("temperature");
  if (
    temp
      ? input < -100 || input > 70
      : input < 0 || input > (key === "daylight_duration" ? 86400 : 10000)
  )
    throw new Error("WEATHER_VALUE_RANGE");
  return input;
}
export function parseDaily(raw: unknown, dates: string[]): Daily[] {
  const o = validateRegion(raw),
    u = object(o.daily_units),
    d = object(o.daily);
  if (
    u.time !== "iso8601" ||
    !Array.isArray(d.time) ||
    d.time.length !== dates.length ||
    !dates.every((date, i) => date === (d.time as unknown[])[i])
  )
    throw new Error("WEATHER_INVALID_DATES");
  for (const key of fields)
    if (
      u[key] !== DAILY_FIELDS[key] ||
      !Array.isArray(d[key]) ||
      (d[key] as unknown[]).length !== dates.length
    )
      throw new Error("WEATHER_INVALID_UNITS_OR_LENGTH");
  return dates.map((date, i) => {
    const row = { date } as Daily;
    for (const k of fields) row[k] = value((d[k] as unknown[])[i], k);
    const min = row.temperature_2m_min,
      max = row.temperature_2m_max,
      mean = row.temperature_2m_mean;
    if (
      (min !== null && max !== null && min > max) ||
      (mean !== null && min !== null && mean < min) ||
      (mean !== null && max !== null && mean > max)
    )
      throw new Error("WEATHER_TEMPERATURE_ORDER");
    return row;
  });
}
const dec = Decimal.clone({ precision: 30, rounding: Decimal.ROUND_HALF_UP });
export function aggregate(month: string, rows: Daily[]) {
  const expectedDays = getDaysInMonth(month),
    dates = dayRange(month + "-01", month + "-" + String(expectedDays).padStart(2, "0"));
  if (
    new Set(rows.map((r) => r.date)).size !== rows.length ||
    rows.some((r) => !dates.includes(r.date))
  )
    throw new Error("WEATHER_INVALID_MONTH");
  const coverage = Object.fromEntries(
    fields.map((k) => [k, { validDays: rows.filter((r) => r[k] !== null).length, expectedDays }]),
  );
  const full = (k: Field) => coverage[k].validDays === expectedDays;
  const values = (k: Field) => rows.map((r) => r[k]).filter((v): v is number => v !== null);
  const sum = (k: Field, precision: number) =>
    full(k)
      ? values(k)
          .reduce((s, v) => s.plus(v), new dec(0))
          .toFixed(precision)
      : null;
  const mean = (k: Field) =>
    full(k)
      ? values(k)
          .reduce((s, v) => s.plus(v), new dec(0))
          .div(expectedDays)
          .toFixed(2)
      : null;
  const count = (k: Field, p: (v: number) => boolean) =>
    full(k) ? values(k).filter(p).length : null;
  const availableDays = rows.filter((r) => fields.some((k) => r[k] !== null)).length;
  const totalHdd = full("temperature_2m_mean")
    ? rows
        .reduce((s, r) => s.plus(calculateDailyHdd(r.temperature_2m_mean)!), new dec(0))
        .toFixed(2)
    : null;
  const metricCoverage: Record<string, { validDays: number; expectedDays: number }> = {
    ...coverage,
    hdd: coverage.temperature_2m_mean,
    snowfallDays: coverage.snowfall_sum,
    frostDays: coverage.temperature_2m_min,
    hotDays: coverage.temperature_2m_max,
    dryDays: coverage.precipitation_sum,
  };
  const isComplete = fields.every(full);
  return {
    month,
    expectedDays,
    availableDays,
    isComplete,
    metricCoverage,
    hddMethod: HDD_METHOD,
    averageTemperature: mean("temperature_2m_mean"),
    minimumTemperature: full("temperature_2m_min")
      ? new dec(Math.min(...values("temperature_2m_min"))).toFixed(2)
      : null,
    maximumTemperature: full("temperature_2m_max")
      ? new dec(Math.max(...values("temperature_2m_max"))).toFixed(2)
      : null,
    totalPrecipitationMm: sum("precipitation_sum", 3),
    totalRainfallMm: sum("rain_sum", 3),
    totalSnowfallCm: sum("snowfall_sum", 3),
    snowfallDays: count("snowfall_sum", (v) => v > 0),
    frostDays: count("temperature_2m_min", (v) => v < 0),
    averageDaylightSeconds: mean("daylight_duration"),
    averageDailyMaxWindKmh: mean("wind_speed_10m_max"),
    totalHdd,
  };
}
export function parseForecast(raw: unknown, today: string) {
  const dates = dayRange(today, shiftDay(today, 2)),
    days = parseDaily(raw, dates);
  const o = validateRegion(raw),
    h = object(o.hourly),
    u = object(o.hourly_units);
  const vars = {
    temperature_2m: "°C",
    precipitation: "mm",
    rain: "mm",
    snowfall: "cm",
    wind_speed_10m: "km/h",
  } as const;
  const keys = Object.keys(vars) as (keyof typeof vars)[];
  const expected = dates.flatMap((d) =>
    Array.from({ length: 24 }, (_, i) => d + "T" + String(i).padStart(2, "0") + ":00"),
  );
  if (
    !Array.isArray(h.time) ||
    h.time.length !== expected.length ||
    !expected.every((t, i) => t === (h.time as unknown[])[i]) ||
    u.time !== "iso8601"
  )
    throw new Error("FORECAST_HOURLY_TIME");
  for (const k of keys)
    if (u[k] !== vars[k] || !Array.isArray(h[k]) || (h[k] as unknown[]).length !== expected.length)
      throw new Error("FORECAST_HOURLY_FIELDS");
  const safe = (v: unknown, key: string) => {
    if (v === null) return null;
    if (
      typeof v !== "number" ||
      !Number.isFinite(v) ||
      (key === "temperature_2m" ? v < -100 || v > 70 : v < 0 || v > 10000)
    )
      throw new Error("FORECAST_VALUE");
    return v;
  };
  const hours = expected.map((time, i) => ({
    time,
    temperature: safe((h.temperature_2m as unknown[])[i], "temperature_2m"),
    precipitationMm: safe((h.precipitation as unknown[])[i], "precipitation"),
    rainfallMm: safe((h.rain as unknown[])[i], "rain"),
    snowfallCm: safe((h.snowfall as unknown[])[i], "snowfall"),
    windSpeedKmh: safe((h.wind_speed_10m as unknown[])[i], "wind_speed_10m"),
  }));
  // Current conditions are optional, and only accepted with matching units and time.
  let current: null | {
    time: string;
    temperature: number | null;
    precipitationMm: number | null;
    windSpeedKmh: number | null;
  } = null;
  if (o.current && o.current_units) {
    const c = object(o.current),
      cu = object(o.current_units);
    if (
      typeof c.time === "string" &&
      c.time.startsWith(today + "T") &&
      cu.temperature_2m === "°C" &&
      cu.precipitation === "mm" &&
      cu.wind_speed_10m === "km/h"
    )
      current = {
        time: c.time,
        temperature: safe(c.temperature_2m, "temperature_2m"),
        precipitationMm: safe(c.precipitation, "precipitation"),
        windSpeedKmh: safe(c.wind_speed_10m, "wind_speed_10m"),
      };
  }
  return {
    days: days.map((r) => ({
      date: r.date,
      temperatureMean: r.temperature_2m_mean,
      temperatureMin: r.temperature_2m_min,
      temperatureMax: r.temperature_2m_max,
      precipitationMm: r.precipitation_sum,
      rainfallMm: r.rain_sum,
      snowfallCm: r.snowfall_sum,
      windSpeedMaxKmh: r.wind_speed_10m_max,
    })),
    hours,
    current,
    complete:
      days.every((r) => fields.every((k) => r[k] !== null)) &&
      hours.every((h) => Object.entries(h).every(([k, v]) => k === "time" || v !== null)),
  };
}
