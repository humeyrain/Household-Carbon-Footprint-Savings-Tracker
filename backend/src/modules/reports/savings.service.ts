import Decimal from "decimal.js";
import { z } from "zod";
import { getPool } from "../../db/pool";
import { getCurrentMonth } from "../../utils/calendar";
import { compareRows } from "./comparison.service";
import type { ComparisonRow } from "./comparison.service";
import type { ResourceType } from "../calculation/calculation.types";
const D = Decimal.clone({ precision: 50, rounding: Decimal.ROUND_HALF_UP });
const resources: ResourceType[] = ["ELECTRICITY", "NATURAL_GAS", "WATER"];
const units = { ELECTRICITY: "kWh", NATURAL_GAS: "Sm3", WATER: "m3" };
const schema = z.object({ month: z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/) }).strict();
export type SavingsRow = ComparisonRow & {
  resourceType: ResourceType | null;
  factor: string | null;
  factorVersion: string | null;
};
const mean = (xs: Decimal[]) => xs.reduce((s, x) => s.plus(x), new D(0)).div(xs.length);
export function calculateSavings(month: string, rows: SavingsRow[], now = getCurrentMonth()) {
  const context = rows.find((r) => r.month === month);
  const items = resources.map((resourceType) => {
    const matching = rows.filter((r) => r.resourceType === resourceType);
    const aligned = rows.filter((r) => r.month === month && r.resourceType !== resourceType)[0];
    const inputs =
      matching.some((r) => r.month === month) || !aligned
        ? matching
        : [...matching, { ...aligned, quantity: null }];
    const compare = compareRows(month, resourceType, inputs, now),
      c = compare.primaryComparison;
    const base = { resourceType, unit: units[resourceType], status: compare.status };
    if (!c)
      return {
        ...base,
        baselineType: null,
        baselineMonths: [] as string[],
        comparisonMetric: null,
        referenceValue: null,
        currentValue: null,
        observedReduction: null,
        householdObservedReduction: null,
        estimatedEmissionReduction: null,
        factorVersions: [] as string[],
        limitations: compare.limitations,
      };
    const selected = matching.find((r) => r.month === month)!;
    const refs = c.baselineMonths.map((m) => matching.find((r) => r.month === m)!);
    const householdComparable =
      refs.every(
        (r) =>
          r.members === selected.members &&
          r.locationId === selected.locationId &&
          r.hasGas === selected.hasGas,
      ) &&
      !c.limitations.includes("HOUSEHOLD_CONTEXT_CHANGED") &&
      !c.limitations.includes("EQUIPMENT_OR_GARDEN_CHANGED");
    const versionSet = [
      ...new Set(
        [selected.factorVersion, ...refs.map((r) => r.factorVersion)].filter(
          (x): x is string => x !== null,
        ),
      ),
    ];
    const limitations = [...c.limitations];
    if (!householdComparable) limitations.push("HOUSEHOLD_TOTAL_NOT_COMPARABLE");
    if (versionSet.length > 1) limitations.push("EMISSION_FACTOR_VERSION_CHANGED");
    const emission =
      householdComparable && selected.factor !== null && refs.every((r) => r.factor !== null)
        ? mean(refs.map((r) => new D(r.quantity!).mul(r.factor!))).minus(
            new D(selected.quantity!).mul(selected.factor),
          )
        : null;
    return {
      ...base,
      baselineType: c.baselineType,
      baselineMonths: c.baselineMonths,
      comparisonMetric: c.metric,
      referenceValue: c.referenceValue,
      currentValue: c.currentValue,
      observedReduction: new D(c.referenceValue).minus(c.currentValue).toFixed(),
      householdObservedReduction: householdComparable
        ? mean(refs.map((r) => new D(r.quantity!)))
            .minus(selected.quantity!)
            .toFixed()
        : null,
      estimatedEmissionReduction: emission?.toFixed() ?? null,
      factorVersions: versionSet,
      limitations,
    };
  });
  const applicable = context
    ? items.filter((x) => x.resourceType !== "NATURAL_GAS" || context.hasGas)
    : items;
  const key = (xs: string[]) => [...xs].sort().join(",");
  const consistent =
    !!context &&
    applicable.every(
      (x) =>
        x.estimatedEmissionReduction !== null &&
        x.baselineMonths.length > 0 &&
        key(x.baselineMonths) === key(applicable[0].baselineMonths),
    );
  const total = consistent
    ? applicable.reduce((s, r) => s.plus(r.estimatedEmissionReduction!), new D(0)).toFixed(2)
    : null;
  return {
    month,
    resources: items,
    combinedEstimatedEmissionReduction: total,
    emissionUnit: "kg CO2e",
    combinedBaselineMonths: consistent ? applicable[0].baselineMonths : [],
    limitations: consistent ? [] : ["COMPLETE_COMPARABLE_COMMON_BASELINE_REQUIRED"],
    explanation:
      "Gözlenen farklar önerilerin kanıtlanmış etkisi değildir. Farklı fiziksel birimler toplanmaz.",
  };
}
export async function getSavings(userId: string, query: unknown) {
  const { month } = schema.parse(query);
  const r = await getPool().query<SavingsRow>(
    `SELECT to_char(m.month,'YYYY-MM') AS month,c.resource_type AS "resourceType",
 c.quantity::text AS quantity,m.members,m.has_gas AS "hasGas",m.heating_type AS "heatingType",
 m.gas_includes_heating AS "gasIncludesHeating",m.location_id AS "locationId",m.uses_electric_heater AS "usesElectricHeater",
 m.uses_air_conditioner AS "usesAirConditioner",m.has_garden AS "hasGarden",w.total_hdd::text AS "totalHdd",w.hdd_method AS "hddMethod",
 f.factor_value::text AS factor,f.version AS "factorVersion" FROM public.households h JOIN public.household_months m ON m.household_id=h.id
 LEFT JOIN public.consumption_records c ON c.household_month_id=m.id LEFT JOIN public.emission_factors f ON f.id=c.emission_factor_id
 LEFT JOIN public.weather_monthly w ON w.location_id=m.location_id AND w.month=m.month
 WHERE h.user_id=$1 AND m.month<=$2::date ORDER BY m.month DESC`,
    [userId, month + "-01"],
  );
  return calculateSavings(month, r.rows);
}
