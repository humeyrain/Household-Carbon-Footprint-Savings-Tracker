import { getPool } from "../../db/pool";
import { z } from "zod";
import { getDaysInMonth } from "../../utils/calendar";
import { calculateDailyHdd, HDD_METHOD } from "./hdd";
import {
  aggregate,
  fields,
  REGION,
  localToday,
  shiftDay,
  dayRange,
  parseDaily,
  parseForecast,
} from "./weather-data";
import type { Daily } from "./weather-data";

const monthQuery = z
  .object({ month: z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/) })
  .strict();
const jobs = new Map<string, Promise<unknown>>();
const failures = new Map<string, number>();
const maxJobs = 3;
async function guarded<T>(key: string, fn: () => Promise<T>): Promise<T | null> {
  const active = jobs.get(key);
  if (active) return active as Promise<T>;
  const now = Date.now();
  for (const [k, until] of failures) if (until <= now) failures.delete(k);
  if (failures.has(key) || jobs.size >= maxJobs || failures.size >= 256) return null;
  const task = fn();
  jobs.set(key, task);
  try {
    return await task;
  } catch (error) {
    failures.set(key, Date.now() + 5 * 60 * 1000);
    throw error;
  } finally {
    jobs.delete(key);
  }
}
async function fetchWeather(endpoint: string, query: Record<string, string>) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    latitude: String(REGION.latitude),
    longitude: String(REGION.longitude),
    timezone: REGION.timezone,
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    precipitation_unit: "mm",
    daily: fields.join(","),
    ...query,
  }).toString();
  // Fixed URLs; no user-supplied coordinates, host or provider query.
  const response = await fetch(url, {
    signal: AbortSignal.timeout(9000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("WEATHER_PROVIDER_STATUS");
  return response.json() as Promise<unknown>;
}
async function locationId(): Promise<string> {
  const r = await getPool().query(
    "SELECT id FROM public.weather_locations WHERE location_code=$1 AND is_active AND latitude=$2 AND longitude=$3 AND timezone=$4",
    [REGION.code, REGION.latitude, REGION.longitude, REGION.timezone],
  );
  if (!r.rows[0]) throw new Error("WEATHER_LOCATION_UNAVAILABLE");
  return r.rows[0].id;
}
const monthlySelect = `SELECT to_char(month,'YYYY-MM') AS month, average_temperature AS "averageTemperature",
 minimum_temperature AS "minimumTemperature", maximum_temperature AS "maximumTemperature",
 total_precipitation_mm AS "totalPrecipitationMm",total_rainfall_mm AS "totalRainfallMm",total_snowfall_cm AS "totalSnowfallCm",
 snowfall_days AS "snowfallDays",frost_days AS "frostDays",average_daylight_seconds AS "averageDaylightSeconds",
 average_daily_max_wind_kmh AS "averageDailyMaxWindKmh",total_hdd AS "totalHdd",expected_days AS "expectedDays",
 available_days AS "availableDays",is_complete AS "isComplete",metric_coverage AS "metricCoverage",hdd_method AS "hddMethod",calculated_at AS "calculatedAt"
 FROM public.weather_monthly WHERE location_id=$1 AND month=$2::date`;
async function persistHistory(id: string, month: string, days: Daily[]) {
  const a = aggregate(month, days),
    client = await getPool().connect();
  try {
    await client.query("BEGIN");
    // Lock the same location for concurrent history writes across processes.
    await client.query("SELECT pg_advisory_xact_lock($1::bigint)", [id]);
    for (const r of days) {
      await client.query(
        `INSERT INTO public.weather_daily(location_id,weather_date,temperature_mean,temperature_min,temperature_max,
 precipitation_mm,rainfall_mm,snowfall_cm,wind_speed_max_kmh,daylight_seconds,hdd,source,source_dataset,hdd_method,fetched_at)
 VALUES($1,$2::date,$3,$4,$5,$6,$7,$8,$9,$10,$11,'Open-Meteo','ERA5',$12,now())
 ON CONFLICT(location_id,weather_date) DO UPDATE SET temperature_mean=EXCLUDED.temperature_mean,temperature_min=EXCLUDED.temperature_min,
 temperature_max=EXCLUDED.temperature_max,precipitation_mm=EXCLUDED.precipitation_mm,rainfall_mm=EXCLUDED.rainfall_mm,
 snowfall_cm=EXCLUDED.snowfall_cm,wind_speed_max_kmh=EXCLUDED.wind_speed_max_kmh,daylight_seconds=EXCLUDED.daylight_seconds,
 hdd=EXCLUDED.hdd,source=EXCLUDED.source,source_dataset=EXCLUDED.source_dataset,hdd_method=EXCLUDED.hdd_method,fetched_at=EXCLUDED.fetched_at`,
        [
          id,
          r.date,
          r.temperature_2m_mean,
          r.temperature_2m_min,
          r.temperature_2m_max,
          r.precipitation_sum,
          r.rain_sum,
          r.snowfall_sum,
          r.wind_speed_10m_max,
          r.daylight_duration,
          calculateDailyHdd(r.temperature_2m_mean),
          HDD_METHOD,
        ],
      );
    }
    await client.query(
      `INSERT INTO public.weather_monthly(location_id,month,average_temperature,minimum_temperature,maximum_temperature,
 total_precipitation_mm,total_rainfall_mm,total_snowfall_cm,snowfall_days,frost_days,average_daylight_seconds,average_daily_max_wind_kmh,total_hdd,
 expected_days,available_days,metric_coverage,is_complete,hdd_method,source,calculated_at)
 VALUES($1,$2::date,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17,$18,'Open-Meteo',now())
 ON CONFLICT(location_id,month) DO UPDATE SET average_temperature=EXCLUDED.average_temperature,
 minimum_temperature=EXCLUDED.minimum_temperature,maximum_temperature=EXCLUDED.maximum_temperature,total_precipitation_mm=EXCLUDED.total_precipitation_mm,
 total_rainfall_mm=EXCLUDED.total_rainfall_mm,total_snowfall_cm=EXCLUDED.total_snowfall_cm,snowfall_days=EXCLUDED.snowfall_days,
 frost_days=EXCLUDED.frost_days,average_daylight_seconds=EXCLUDED.average_daylight_seconds,average_daily_max_wind_kmh=EXCLUDED.average_daily_max_wind_kmh,
 total_hdd=EXCLUDED.total_hdd,expected_days=EXCLUDED.expected_days,available_days=EXCLUDED.available_days,metric_coverage=EXCLUDED.metric_coverage,
 is_complete=EXCLUDED.is_complete,hdd_method=EXCLUDED.hdd_method,source=EXCLUDED.source,calculated_at=EXCLUDED.calculated_at`,
      [
        id,
        month + "-01",
        a.averageTemperature,
        a.minimumTemperature,
        a.maximumTemperature,
        a.totalPrecipitationMm,
        a.totalRainfallMm,
        a.totalSnowfallCm,
        a.snowfallDays,
        a.frostDays,
        a.averageDaylightSeconds,
        a.averageDailyMaxWindKmh,
        a.totalHdd,
        a.expectedDays,
        a.availableDays,
        JSON.stringify(a.metricCoverage),
        a.isComplete,
        HDD_METHOD,
      ],
    );
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
export async function getMonthlyWeather(query: unknown) {
  const { month } = monthQuery.parse(query),
    today = localToday(),
    start = month + "-01",
    last = month + "-" + String(getDaysInMonth(month)).padStart(2, "0");
  const basic = {
    month,
    location: REGION,
    source: "Open-Meteo",
    sourceDataset: "ERA5",
    dataType: "HISTORICAL",
    units: {
      temperature: "°C",
      precipitation: "mm",
      snowfall: "cm",
      hdd: "°C days",
      wind: "km/h",
      daylight: "s",
    },
  };
  const empty = {
    ...basic,
    availability: "UNAVAILABLE",
    expectedDays: getDaysInMonth(month),
    availableDays: 0,
    isComplete: false,
    metricCoverage: {},
    totalHdd: null,
    averageTemperature: null,
    minimumTemperature: null,
    maximumTemperature: null,
    totalPrecipitationMm: null,
    totalRainfallMm: null,
    totalSnowfallCm: null,
    snowfallDays: null,
    frostDays: null,
    averageDaylightSeconds: null,
    averageDailyMaxWindKmh: null,
    hddMethod: HDD_METHOD,
    calculatedAt: null,
  };
  // ERA5 historical data has a publication delay. Never store predicted days as history.
  const latest = shiftDay(today, -5),
    end = last < latest ? last : latest;
  if (start > end || month < "1940-01") return empty;
  const id = await locationId();
  const read = async () => (await getPool().query(monthlySelect, [id, start])).rows[0];
  let row = await read();
  if (
    !row?.isComplete &&
    (!row || Date.now() - new Date(row.calculatedAt).getTime() > 6 * 3600000)
  ) {
    try {
      await guarded("archive:" + month, async () => {
        const raw = await fetchWeather("https://archive-api.open-meteo.com/v1/archive", {
          start_date: start,
          end_date: end,
          models: "era5",
        });
        const days = parseDaily(raw, dayRange(start, end));
        if (!days.some((r) => fields.some((k) => r[k] !== null))) throw new Error("WEATHER_EMPTY");
        // Do not replace cached partial data with a less complete provider response.
        const next = aggregate(month, days);
        const previous = await read();
        if (
          previous &&
          (previous.availableDays > next.availableDays ||
            fields.some(
              (k) =>
                (previous.metricCoverage?.[k]?.validDays ?? 0) > next.metricCoverage[k].validDays,
            ))
        )
          return;
        await persistHistory(id, month, days);
      });
      row = await read();
    } catch {
      /* provider or refresh failure: serve last validated cache, if present */
    }
  }
  return row
    ? {
        ...basic,
        ...row,
        availability: row.isComplete
          ? "AVAILABLE"
          : row.availableDays > 0
            ? "PARTIAL"
            : "UNAVAILABLE",
      }
    : empty;
}
export async function getForecast() {
  const id = await locationId(),
    today = localToday();
  const basic = {
    locationCode: REGION.code,
    timezone: REGION.timezone,
    source: "Open-Meteo",
    dataType: "FORECAST",
  };
  const read = async () =>
    (
      await getPool().query(
        'SELECT payload,fetched_at AS "fetchedAt",expires_at AS "expiresAt" FROM public.weather_forecast_cache WHERE location_id=$1',
        [id],
      )
    ).rows[0];
  let row = await read();
  const valid = (r: any) =>
    r && new Date(r.expiresAt).getTime() > Date.now() && r.payload?.days?.[0]?.date === today;
  if (!valid(row)) {
    try {
      await guarded("forecast", async () => {
        const raw = await fetchWeather("https://api.open-meteo.com/v1/forecast", {
          forecast_days: "3",
          current: "temperature_2m,precipitation,wind_speed_10m",
          hourly: "temperature_2m,precipitation,rain,snowfall,wind_speed_10m",
        });
        const data = parseForecast(raw, today);
        const fetched = new Date(),
          expires = new Date(fetched.getTime() + 3 * 3600000);
        await getPool().query(
          `INSERT INTO public.weather_forecast_cache(location_id,payload,source,fetched_at,expires_at,forecast_start,forecast_end)
     VALUES($1,$2::jsonb,'Open-Meteo',$3,$4,$5::timestamptz,$6::timestamptz)
     ON CONFLICT(location_id) DO UPDATE SET payload=EXCLUDED.payload,source=EXCLUDED.source,fetched_at=EXCLUDED.fetched_at,
     expires_at=EXCLUDED.expires_at,forecast_start=EXCLUDED.forecast_start,forecast_end=EXCLUDED.forecast_end
     WHERE public.weather_forecast_cache.fetched_at<=EXCLUDED.fetched_at`,
          [
            id,
            JSON.stringify(data),
            fetched,
            expires,
            today + "T00:00:00+03:00",
            shiftDay(today, 3) + "T00:00:00+03:00",
          ],
        );
      });
      row = await read();
    } catch {
      /* do not return expired forecast as valid */
    }
  }
  if (!valid(row))
    return {
      ...basic,
      availability: row ? "EXPIRED" : "UNAVAILABLE",
      fetchedAt: row?.fetchedAt ?? null,
      expiresAt: row?.expiresAt ?? null,
      days: [],
      hours: [],
      current: null,
    };
  return {
    ...basic,
    availability: row.payload.complete ? "AVAILABLE" : "PARTIAL",
    fetchedAt: row.fetchedAt,
    expiresAt: row.expiresAt,
    days: row.payload.days,
    hours: row.payload.hours,
    current: row.payload.current,
  };
}
