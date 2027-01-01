import { z } from "zod";
import Decimal from "decimal.js";
import { getPool } from "../../db/pool";
import { getDaysInMonth, getCurrentMonth } from "../../utils/calendar";
import { getComparison } from "../reports/comparison.service";
import { getForecast, getMonthlyWeather } from "../weather/weather.service";
import { evaluateAdvice, evaluateForecast } from "./advice.engine";
import type { Context, HistoricalWeather, ForecastInput } from "./advice.engine";
import type { ResourceType } from "../calculation/calculation.types";
const schema = z
  .object({
    month: z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/),
    refreshWeather: z.literal("1").optional(),
  })
  .strict();
const kinds: ResourceType[] = ["ELECTRICITY", "NATURAL_GAS", "WATER"];
type DbContext = Context & { locationId: string };
type Day = {
  month: string;
  date: string;
  max: string | null;
  precip: string | null;
  daylight: string | null;
};
const D = Decimal.clone({ precision: 40 });
function stats(month: string, days: Day[]) {
  const rows = days.filter((r) => r.month === month).sort((a, b) => a.date.localeCompare(b.date)),
    expected = getDaysInMonth(month);
  const complete = (key: "max" | "precip" | "daylight") =>
    rows.length === expected && rows.every((r) => r[key] !== null);
  const hot = complete("max")
    ? new D(rows.filter((r) => Number(r.max) >= 30).length).div(expected)
    : null;
  const daylight = complete("daylight")
    ? rows.reduce((sum, r) => sum.plus(r.daylight!), new D(0)).div(expected)
    : null;
  let hotDry = false,
    streak: Day[] = [];
  for (const r of rows) {
    const previous = streak[streak.length - 1];
    const adjacent =
      !previous ||
      new Date(r.date + "T00:00:00Z").getTime() -
        new Date(previous.date + "T00:00:00Z").getTime() ===
        86400000;
    if (r.precip === null || Number(r.precip) >= 1) {
      streak = [];
      continue;
    }
    if (!adjacent) streak = [];
    streak.push(r);
    if (streak.length >= 3 && streak.some((d) => d.max !== null && Number(d.max) >= 30))
      hotDry = true;
  }
  return {
    hot,
    daylight,
    hotDry: hotDry ? true : complete("max") && complete("precip") ? false : null,
  };
}
export async function historicalAdvice(userId: string, query: unknown) {
  const { month, refreshWeather } = schema.parse(query);
  const result = await getPool().query<DbContext>(
    `SELECT m.has_gas AS "hasGas",m.heating_type AS "heatingType",m.gas_includes_heating AS "gasIncludesHeating",
 m.uses_electric_heater AS "usesElectricHeater",m.uses_air_conditioner AS "usesAirConditioner",m.has_garden AS "hasGarden",m.location_id AS "locationId"
 FROM public.household_months m JOIN public.households h ON h.id=m.household_id WHERE h.user_id=$1 AND m.month=$2::date`,
    [userId, month + "-01"],
  );
  const context = result.rows[0] ?? null;
  const read = () =>
    Promise.all(kinds.map((resourceType) => getComparison(userId, { month, resourceType })));
  let comparisons = await read();
  const periods = [
    ...new Set([month, ...comparisons.flatMap((r) => r.primaryComparison?.baselineMonths ?? [])]),
  ];
  if (refreshWeather && context && month < getCurrentMonth()) {
    // Explicit refresh requested by UI; bounded provider concurrency in weather service.
    for (let i = 0; i < periods.length; i += 3)
      await Promise.allSettled(periods.slice(i, i + 3).map((m) => getMonthlyWeather({ month: m })));
    comparisons = await read();
  }
  const weather: Partial<Record<ResourceType, HistoricalWeather>> = {};
  if (context && month < getCurrentMonth()) {
    const r = await getPool().query<Day>(
      `SELECT to_char(weather_date,'YYYY-MM') AS month,to_char(weather_date,'YYYY-MM-DD') AS date,
   temperature_max::text AS max,precipitation_mm::text AS precip,daylight_seconds::text AS daylight FROM public.weather_daily
   WHERE location_id=$1 AND date_trunc('month',weather_date)::date=ANY($2::date[])`,
      [context.locationId, periods.map((m) => m + "-01")],
    );
    const selected = stats(month, r.rows);
    for (const comparison of comparisons) {
      const months = comparison.primaryComparison?.baselineMonths ?? [],
        refs = months.map((m) => stats(m, r.rows));
      const hot =
        selected.hot !== null && refs.length && refs.every((x) => x.hot !== null)
          ? selected.hot.gt(refs.reduce((s, x) => s.plus(x.hot!), new D(0)).div(refs.length))
          : null;
      const lightRef =
        refs.length && refs.every((x) => x.daylight !== null)
          ? refs.reduce((s, x) => s.plus(x.daylight!), new D(0)).div(refs.length)
          : null;
      weather[comparison.resourceType] = {
        hotProportionIncreased: hot,
        daylightChangePercent:
          selected.daylight !== null && lightRef && !lightRef.isZero()
            ? selected.daylight.minus(lightRef).div(lightRef).times(100).toFixed()
            : null,
        hotWithinDryStreak: selected.hotDry,
      };
    }
  }
  return evaluateAdvice(month, context, comparisons, weather);
}
export async function forecastAdvice(userId: string, preview?: ForecastInput & { source: string }) {
  const r = await getPool().query<Context>(
    `SELECT default_has_gas AS "hasGas",default_heating_type AS "heatingType",
 default_gas_includes_heating AS "gasIncludesHeating", default_uses_electric_heater AS "usesElectricHeater",
 default_uses_air_conditioner AS "usesAirConditioner",default_has_garden AS "hasGarden" 
 FROM public.households WHERE user_id=$1 AND profile_completed`,
    [userId],
  );
  const forecast = preview ?? (await getForecast());
  return {
    ...evaluateForecast(r.rows[0] ?? null, forecast as ForecastInput),
    expiresAt: forecast.expiresAt,
    source: forecast.source,
  };
}
