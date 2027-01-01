import Decimal from "decimal.js";
import { z } from "zod";
import { getPool } from "../../db/pool";
import { getCurrentMonth, getDaysInMonth } from "../../utils/calendar";
import type { ResourceType } from "../calculation/calculation.types";

const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
const schema = z
  .object({
    month: z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/),
    resourceType: z.enum(["ELECTRICITY", "NATURAL_GAS", "WATER"]),
  })
  .strict();
const unit = { ELECTRICITY: "kWh", NATURAL_GAS: "Sm3", WATER: "m3" } as const;
export type ComparisonRow = {
  month: string;
  quantity: string | null;
  members: number;
  hasGas: boolean;
  heatingType: string;
  gasIncludesHeating: boolean;
  locationId: string;
  usesElectricHeater: boolean;
  usesAirConditioner: boolean;
  hasGarden: boolean;
  totalHdd: string | null;
  hddMethod: string | null;
};
type Baseline =
  | "PREVIOUS_MONTH"
  | "PREVIOUS_THREE_VALID_MONTHS"
  | "LIMITED_HISTORY"
  | "RECENT_VALID_MONTH"
  | "PREVIOUS_YEAR_SAME_MONTH";
function offset(month: string, delta: number): string | null {
  const [y, m] = month.split("-").map(Number),
    n = (y - 1) * 12 + m - 1 + delta;
  return n < 0
    ? null
    : String(Math.floor(n / 12) + 1).padStart(4, "0") + "-" + String((n % 12) + 1).padStart(2, "0");
}
const average = (items: Decimal[]) =>
  items.reduce((sum, x) => sum.plus(x), new D(0)).div(items.length);
const pct = (a: Decimal, b: Decimal) =>
  b.isZero() ? null : a.minus(b).div(b).times(100).toFixed();
const valid = (r: ComparisonRow) => r.quantity !== null;
function changed(current: ComparisonRow, previous: ComparisonRow) {
  return (
    current.heatingType !== previous.heatingType ||
    current.gasIncludesHeating !== previous.gasIncludesHeating ||
    current.hasGas !== previous.hasGas ||
    current.locationId !== previous.locationId
  );
}
export function compareRows(
  month: string,
  resourceType: ResourceType,
  rows: ComparisonRow[],
  currentMonth = getCurrentMonth(),
) {
  const current = rows.find((r) => r.month === month),
    gas = resourceType === "NATURAL_GAS";
  const base = {
    month,
    resourceType,
    unit: unit[resourceType],
    currentQuantity: current?.quantity ?? null,
  };
  const empty = (status: string, limitations: string[]) => ({
    ...base,
    status,
    primaryComparison: null,
    additionalComparisons: [],
    limitations,
  });
  if (!current) return empty("MISSING_CONTEXT", ["MONTH_CONTEXT_NOT_FOUND"]);
  if (gas && !current.hasGas) return empty("NOT_APPLICABLE", []);
  if (!valid(current)) return empty("MISSING_RESOURCE", ["CONSUMPTION_MISSING"]);
  if (month >= currentMonth)
    return empty("OPEN_PERIOD", ["FULL_MONTH_COMPARISON_REQUIRES_CLOSED_MONTH"]);
  const past = rows
    .filter((r) => r.month < month && valid(r) && (!gas || r.hasGas))
    .sort((a, b) => b.month.localeCompare(a.month));
  if (!past.length) return empty("NO_HISTORY", ["NO_VALID_REFERENCE"]);
  function comparison(baselineType: Baseline, refs: ComparisonRow[]) {
    const c = current!;
    const quantity = (r: ComparisonRow) => new D(r.quantity!);
    const metric = (r: ComparisonRow) => (gas ? quantity(r) : quantity(r).div(r.members));
    const daily = (r: ComparisonRow) => metric(r).div(getDaysInMonth(r.month));
    const a = metric(c),
      b = average(refs.map(metric)),
      ad = daily(c),
      bd = average(refs.map(daily));
    const limitations: string[] = [];
    const comparable = refs.every((r) => (gas ? !changed(c, r) : r.locationId === c.locationId));
    if (!comparable) limitations.push("HOUSEHOLD_CONTEXT_CHANGED");
    if (refs.some((r) => r.members !== c.members)) limitations.push("MEMBER_COUNT_CHANGED");
    if (
      refs.some(
        (r) =>
          r.usesElectricHeater !== c.usesElectricHeater ||
          r.usesAirConditioner !== c.usesAirConditioner ||
          r.hasGarden !== c.hasGarden,
      )
    )
      limitations.push("EQUIPMENT_OR_GARDEN_CHANGED");
    if (refs.some((r) => getDaysInMonth(r.month) !== getDaysInMonth(c.month)))
      limitations.push("MONTH_LENGTH_DIFFERS");
    if (b.isZero()) limitations.push("ZERO_REFERENCE");
    const sameDays = refs.every((r) => getDaysInMonth(r.month) === getDaysInMonth(c.month));
    const weatherValid =
      c.totalHdd !== null &&
      c.hddMethod === "EUROSTAT_15_18" &&
      refs.every(
        (r) => r.totalHdd !== null && r.hddMethod === c.hddMethod && r.locationId === c.locationId,
      );
    const hdd = (r: ComparisonRow) =>
      sameDays ? new D(r.totalHdd!) : new D(r.totalHdd!).div(getDaysInMonth(r.month));
    const currentHdd = weatherValid ? hdd(c) : null,
      referenceHdd = weatherValid ? average(refs.map(hdd)) : null;
    if (!weatherValid) limitations.push("WEATHER_UNAVAILABLE");
    return {
      baselineType,
      baselineMonths: refs.map((r) => r.month),
      metric: gas ? "HOUSEHOLD_TOTAL" : "PER_PERSON",
      currentValue: a.toFixed(),
      referenceValue: b.toFixed(),
      absoluteChange: a.minus(b).toFixed(),
      percentageChange: pct(a, b),
      unit: unit[resourceType],
      dailyMetric: gas ? "DAILY_HOUSEHOLD" : "DAILY_PER_PERSON",
      currentDailyValue: ad.toFixed(),
      referenceDailyValue: bd.toFixed(),
      dailyPercentageChange: pct(ad, bd),
      currentMonthlyHdd: weatherValid ? c.totalHdd : null,
      referenceMonthlyHdd: weatherValid
        ? average(refs.map((r) => new D(r.totalHdd!))).toFixed()
        : null,
      hddMetric: sameDays ? "MONTHLY" : "DAILY_NORMALIZED",
      currentHdd: currentHdd?.toFixed() ?? null,
      referenceHdd: referenceHdd?.toFixed() ?? null,
      hddChangePercent: currentHdd && referenceHdd ? pct(currentHdd, referenceHdd) : null,
      comparable,
      limitations,
    };
  }
  if (!gas) {
    const refs = past.filter((r) => r.locationId === current.locationId).slice(0, 3);
    if (!refs.length) return empty("NO_HISTORY", ["NO_COMPARABLE_REFERENCE"]);
    const result = comparison(
      refs.length === 3 ? "PREVIOUS_THREE_VALID_MONTHS" : "LIMITED_HISTORY",
      refs,
    );
    return {
      ...base,
      status: "AVAILABLE",
      primaryComparison: result,
      additionalComparisons: [],
      limitations: result.limitations,
    };
  }
  const previousYear = past.find((r) => r.month === offset(month, -12));
  const previousMonth = past.find((r) => r.month === offset(month, -1));
  const other = past.find(
    (r) =>
      r.month !== previousYear?.month && r.month !== previousMonth?.month && !changed(current, r),
  );
  const candidates = [
    previousYear ? comparison("PREVIOUS_YEAR_SAME_MONTH", [previousYear]) : null,
    previousMonth ? comparison("PREVIOUS_MONTH", [previousMonth]) : null,
    other ? comparison("RECENT_VALID_MONTH", [other]) : null,
  ].filter((r): r is NonNullable<typeof r> => r !== null);
  if (!candidates.length) candidates.push(comparison("RECENT_VALID_MONTH", [past[0]]));
  const primary = candidates.find((r) => r.comparable) ?? null;
  return {
    ...base,
    status: primary ? "AVAILABLE" : "NO_COMPARABLE_HISTORY",
    primaryComparison: primary,
    additionalComparisons: candidates.filter((x) => x !== primary),
    limitations: primary?.limitations ?? ["HOUSEHOLD_CONTEXT_CHANGED"],
  };
}
export async function getComparison(userId: string, query: unknown) {
  const { month, resourceType } = schema.parse(query);
  const result = await getPool().query<ComparisonRow>(
    `SELECT to_char(m.month,'YYYY-MM') AS month,
  c.quantity::text AS quantity,m.members,m.has_gas AS "hasGas",m.heating_type AS "heatingType",
  m.gas_includes_heating AS "gasIncludesHeating",m.location_id AS "locationId",
  m.uses_electric_heater AS "usesElectricHeater",m.uses_air_conditioner AS "usesAirConditioner",m.has_garden AS "hasGarden",
  w.total_hdd::text AS "totalHdd",w.hdd_method AS "hddMethod"
  FROM public.households h JOIN public.household_months m ON m.household_id=h.id
  LEFT JOIN public.consumption_records c ON c.household_month_id=m.id AND c.resource_type=$3
  LEFT JOIN public.weather_monthly w ON w.month=m.month AND w.location_id=m.location_id
  WHERE h.user_id=$1 AND m.month<=$2::date AND (m.month=$2::date OR c.id IS NOT NULL) ORDER BY m.month DESC`,
    [userId, month + "-01", resourceType],
  );
  return compareRows(month, resourceType, result.rows);
}
