import { z } from "zod";
import { getPool } from "../../db/pool";
import { getCurrentMonth } from "../../utils/calendar";
import { calculateMonthlyFootprint, formatEmission } from "../calculation/emission.service";
import type { ResourceType } from "../calculation/calculation.types";

const monthSchema = z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/);
const monthlyQuery = z.object({ month: monthSchema }).strict();
const historyQuery = z
  .object({
    endMonth: monthSchema,
    months: z.enum(["6", "12"]),
  })
  .strict()
  .superRefine(({ endMonth, months }, ctx) => {
    const [year, month] = endMonth.split("-").map(Number);
    if ((year - 1) * 12 + month < Number(months))
      ctx.addIssue({
        code: "custom",
        path: ["endMonth"],
        message: "Month range is outside supported years",
      });
  });
const kinds: ResourceType[] = ["ELECTRICITY", "NATURAL_GAS", "WATER"];
const units = { ELECTRICITY: "kWh", NATURAL_GAS: "Sm3", WATER: "m3" } as const;
type DataRow = {
  month: string;
  members: number;
  hasGas: boolean;
  weatherComplete: boolean | null;
  weatherDays: number | null;
  resourceType: ResourceType | null;
  quantity: string | null;
  factor: string | null;
  factorId: string | null;
  factorVersion: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  geographicalScope: string | null;
  factorLimitations: string | null;
};

function monthsEndingAt(end: string, count: number): string[] {
  const [year, month] = end.split("-").map(Number);
  const last = (year - 1) * 12 + month - 1;
  return Array.from({ length: count }, (_, i) => {
    const index = last - count + 1 + i;
    return (
      String(Math.floor(index / 12) + 1).padStart(4, "0") +
      "-" +
      String((index % 12) + 1).padStart(2, "0")
    );
  });
}

async function readRows(userId: string, months: string[]): Promise<DataRow[]> {
  const result = await getPool().query<DataRow>(
    `SELECT to_char(m.month,'YYYY-MM') AS month, m.members, m.has_gas AS "hasGas",
       w.is_complete AS "weatherComplete", w.available_days AS "weatherDays",
       c.resource_type AS "resourceType", c.quantity::text AS quantity,
       f.factor_value::text AS factor, f.id AS "factorId",f.version AS "factorVersion",
       f.source_name AS "sourceName", f.source_url AS "sourceUrl",
       f.geographical_scope AS "geographicalScope", f.limitations AS "factorLimitations"
     FROM public.households h
     JOIN public.household_months m ON m.household_id=h.id
     LEFT JOIN public.consumption_records c ON c.household_month_id=m.id
     LEFT JOIN public.emission_factors f ON f.id=c.emission_factor_id
     LEFT JOIN public.weather_monthly w ON w.location_id=m.location_id AND w.month=m.month
     WHERE h.user_id=$1 AND m.month BETWEEN $2::date AND $3::date
     ORDER BY m.month,c.resource_type`,
    [userId, months[0] + "-01", months[months.length - 1] + "-01"],
  );
  return result.rows;
}

function assemble(month: string, current: string, rows: DataRow[]) {
  const periodStatus = month < current ? "CLOSED" : month === current ? "OPEN" : "FUTURE";
  const context = rows[0];
  const base = { month, periodStatus, emissionUnit: "kg CO2e" };
  if (!context)
    return {
      ...base,
      members: null,
      hasGas: null,
      completeness: { status: "MISSING_CONTEXT", missingResources: null },
      resources: kinds.map((resourceType) => ({
        resourceType,
        unit: units[resourceType],
        quantity: null,
        estimatedEmissions: null,
        status: "MISSING_CONTEXT",
        emissionFactor: null,
      })),
      availableSubtotalEstimatedEmissions: null,
      totalEstimatedEmissions: null,
      perPersonEstimatedEmissions: null,
      weatherAvailability: "UNAVAILABLE",
    };
  const recorded = rows.filter((r) => r.resourceType !== null);
  const computed = calculateMonthlyFootprint({
    members: context.members,
    hasGas: context.hasGas,
    records: recorded.map((r) => ({
      resourceType: r.resourceType!,
      quantity: r.quantity!,
      factor: r.factor!,
    })),
  });
  const amounts = {
    ELECTRICITY: computed.electricityKgCo2e,
    NATURAL_GAS: computed.naturalGasKgCo2e,
    WATER: computed.waterKgCo2e,
  };
  const resources = kinds.map((resourceType) => {
    const row = recorded.find((r) => r.resourceType === resourceType);
    const applicable = resourceType !== "NATURAL_GAS" || context.hasGas;
    return {
      resourceType,
      unit: units[resourceType],
      quantity: row?.quantity ?? null,
      estimatedEmissions: formatEmission(amounts[resourceType]),
      status: !applicable ? "NOT_APPLICABLE" : row ? "RECORDED" : "MISSING",
      emissionFactor: row
        ? {
            id: row.factorId,
            value: row.factor,
            version: row.factorVersion,
            sourceName: row.sourceName,
            sourceUrl: row.sourceUrl,
            geographicalScope: row.geographicalScope,
            limitations: row.factorLimitations,
          }
        : null,
    };
  });
  return {
    ...base,
    members: context.members,
    hasGas: context.hasGas,
    completeness: {
      status: computed.isComplete ? "COMPLETE" : "INCOMPLETE",
      missingResources: computed.missingResources,
    },
    resources,
    availableSubtotalEstimatedEmissions: recorded.length
      ? formatEmission(computed.availableSubtotalKgCo2e)
      : null,
    totalEstimatedEmissions: formatEmission(computed.totalKgCo2e),
    perPersonEstimatedEmissions: formatEmission(computed.perPersonKgCo2e),
    weatherAvailability: context.weatherComplete
      ? "AVAILABLE"
      : context.weatherDays && context.weatherDays > 0
        ? "PARTIAL"
        : "UNAVAILABLE",
  };
}

export async function monthlyReport(userId: string, query: unknown) {
  const { month } = monthlyQuery.parse(query);
  const current = getCurrentMonth();
  return assemble(month, current, await readRows(userId, [month]));
}
export async function historyReport(userId: string, query: unknown) {
  const { endMonth, months: requested } = historyQuery.parse(query);
  const months = Number(requested);
  const current = getCurrentMonth();
  const dates = monthsEndingAt(endMonth, months);
  const rows = await readRows(userId, dates);
  return {
    endMonth,
    months,
    items: dates.map((month) => {
      const report = assemble(
        month,
        current,
        rows.filter((row) => row.month === month),
      );
      const { completeness, ...rest } = report;
      return {
        ...rest,
        completeness: completeness.status,
        missingResources: completeness.missingResources,
      };
    }),
  };
}
