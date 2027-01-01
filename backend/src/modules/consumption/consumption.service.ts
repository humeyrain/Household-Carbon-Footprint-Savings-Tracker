import { z } from "zod";
import { getPool } from "../../db/pool";
import { consumptionSchema } from "./consumption.validation";
import { getCurrentMonth } from "../../utils/calendar";
import { calculateResourceEmission, formatEmission } from "../calculation/emission.service";
import type { ResourceType } from "../calculation/calculation.types";

const monthSchema = z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/);
const idSchema = z
  .string()
  .regex(/^[1-9]\d{0,18}$/)
  .refine((id) => /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9223372036854775807n);
const updateSchema = z.object({ quantity: z.string().regex(/^\d{1,15}(\.\d{1,3})?$/) }).strict();
const resources: ResourceType[] = ["ELECTRICITY", "NATURAL_GAS", "WATER"];

export class ConsumptionError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
type RecordRow = {
  id: string;
  month: string;
  resourceType: ResourceType;
  quantity: string;
  unit: string;
  emissionFactorId: string;
  factor: string;
};
const selection = `SELECT c.id, to_char(m.month,'YYYY-MM') AS month,
  c.resource_type AS "resourceType", c.quantity::text AS quantity,
  f.consumption_unit AS unit, c.emission_factor_id AS "emissionFactorId",
  f.factor_value::text AS factor
  FROM public.consumption_records c
  JOIN public.household_months m ON m.id=c.household_month_id
  JOIN public.households h ON h.id=m.household_id
  JOIN public.emission_factors f ON f.id=c.emission_factor_id`;
function present(row: RecordRow) {
  const { factor, ...record } = row;
  return {
    ...record,
    estimatedEmissions: formatEmission(
      calculateResourceEmission({
        resourceType: row.resourceType,
        quantity: row.quantity,
        factor,
      }).toFixed(),
    ),
  };
}
function notFound(): never {
  throw new ConsumptionError(404, "RESOURCE_NOT_FOUND", "Tüketim kaydı bulunamadı.");
}
export async function createConsumption(userId: string, input: unknown) {
  const data = consumptionSchema.parse(input);
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const { rows: households } = await client.query(
      "SELECT id, profile_completed FROM public.households WHERE user_id=$1 FOR UPDATE",
      [userId],
    );
    if (!households[0]?.profile_completed)
      throw new ConsumptionError(
        409,
        "PROFILE_INCOMPLETE",
        "Önce genel hane profilini tamamlayın.",
      );
    const { rows: months } = await client.query(
      "SELECT id, has_gas FROM public.household_months WHERE household_id=$1 AND month=$2::date FOR UPDATE",
      [households[0].id, data.month + "-01"],
    );
    if (!months[0])
      throw new ConsumptionError(
        404,
        "MONTH_CONTEXT_NOT_FOUND",
        "Önce aylık hane profilini kaydedin.",
      );
    if (data.resourceType === "NATURAL_GAS" && !months[0].has_gas)
      throw new ConsumptionError(422, "GAS_NOT_APPLICABLE", "Bu ay doğal gaz haneye uygulanamaz.");
    const duplicate = await client.query(
      "SELECT id FROM public.consumption_records WHERE household_month_id=$1 AND resource_type=$2",
      [months[0].id, data.resourceType],
    );
    if (duplicate.rowCount)
      throw new ConsumptionError(
        409,
        "DUPLICATE_CONSUMPTION",
        "Bu kaynak için aylık kayıt zaten var.",
      );
    const { rows: factors } = await client.query(
      "SELECT id FROM public.emission_factors WHERE resource_type=$1 AND is_active AND (version NOT LIKE 'TEST_ONLY_%' OR current_database()='carbon_tracker_test')",
      [data.resourceType],
    );
    if (factors.length !== 1)
      throw new ConsumptionError(
        503,
        "EMISSION_FACTOR_UNAVAILABLE",
        "Aktif emisyon katsayısı bulunamadı.",
      );
    const inserted = await client.query(
      "INSERT INTO public.consumption_records(household_month_id,resource_type,quantity,emission_factor_id) VALUES($1,$2,$3,$4) RETURNING id",
      [months[0].id, data.resourceType, data.quantity, factors[0].id],
    );
    const result = await client.query<RecordRow>(selection + " WHERE h.user_id=$1 AND c.id=$2", [
      userId,
      inserted.rows[0].id,
    ]);
    const record = present(result.rows[0]);
    await client.query("COMMIT");
    return record;
  } catch (error) {
    await client.query("ROLLBACK");
    if (
      (error as { code?: string; constraint?: string }).code === "23505" &&
      (error as { constraint?: string }).constraint === "uq_consumption_resource"
    )
      throw new ConsumptionError(
        409,
        "DUPLICATE_CONSUMPTION",
        "Bu kaynak için aylık kayıt zaten var.",
      );
    throw error;
  } finally {
    client.release();
  }
}
export async function listConsumption(userId: string, inputMonth: unknown) {
  const month = monthSchema.parse(inputMonth);
  const current = getCurrentMonth();
  const periodStatus = month < current ? "CLOSED" : month === current ? "OPEN" : "FUTURE";
  // One statement gives a consistent snapshot of context and records.
  const result = await getPool().query(
    `SELECT m.id AS context_id, m.has_gas, c.id,
       to_char(m.month,'YYYY-MM') AS month, c.resource_type AS "resourceType",
       c.quantity::text AS quantity, f.consumption_unit AS unit,
       c.emission_factor_id AS "emissionFactorId", f.factor_value::text AS factor
     FROM public.households h JOIN public.household_months m ON m.household_id=h.id
     LEFT JOIN public.consumption_records c ON c.household_month_id=m.id
     LEFT JOIN public.emission_factors f ON f.id=c.emission_factor_id
     WHERE h.user_id=$1 AND m.month=$2::date ORDER BY c.resource_type`,
    [userId, month + "-01"],
  );
  if (!result.rows.length)
    return {
      month,
      periodStatus,
      records: [],
      completeness: { status: "MISSING_CONTEXT", missingResources: null },
    };
  const records = result.rows
    .filter((r) => r.id !== null)
    .map((r) =>
      present({
        id: r.id,
        month: r.month,
        resourceType: r.resourceType,
        quantity: r.quantity,
        unit: r.unit,
        emissionFactorId: r.emissionFactorId,
        factor: r.factor,
      }),
    );
  const required = resources.filter((r) => r !== "NATURAL_GAS" || result.rows[0].has_gas);
  const missingResources = required.filter((r) => !records.some((c) => c.resourceType === r));
  return {
    month,
    periodStatus,
    records,
    completeness: { status: missingResources.length ? "INCOMPLETE" : "COMPLETE", missingResources },
  };
}
export async function getConsumption(userId: string, inputId: unknown) {
  const id = idSchema.parse(inputId);
  const result = await getPool().query<RecordRow>(selection + " WHERE h.user_id=$1 AND c.id=$2", [
    userId,
    id,
  ]);
  if (!result.rows[0]) notFound();
  return present(result.rows[0]);
}
export async function updateConsumption(userId: string, inputId: unknown, input: unknown) {
  const id = idSchema.parse(inputId);
  const { quantity } = updateSchema.parse(input);
  const result = await getPool().query<RecordRow>(
    `WITH changed AS (
      UPDATE public.consumption_records c SET quantity=$3::numeric
      FROM public.household_months m, public.households h
      WHERE c.household_month_id=m.id AND m.household_id=h.id AND h.user_id=$1 AND c.id=$2
      RETURNING c.*
    )
    SELECT c.id,to_char(m.month,'YYYY-MM') AS month,c.resource_type AS "resourceType",
      c.quantity::text AS quantity, f.consumption_unit AS unit,c.emission_factor_id AS "emissionFactorId",f.factor_value::text AS factor
    FROM changed c JOIN public.household_months m ON m.id=c.household_month_id
    JOIN public.emission_factors f ON f.id=c.emission_factor_id`,
    [userId, id, quantity],
  );
  if (!result.rows[0]) notFound();
  return present(result.rows[0]);
}
export async function deleteConsumption(userId: string, inputId: unknown) {
  const id = idSchema.parse(inputId);
  const result = await getPool().query(
    `DELETE FROM public.consumption_records c USING public.household_months m, public.households h
    WHERE c.household_month_id=m.id AND m.household_id=h.id AND h.user_id=$1 AND c.id=$2 RETURNING c.id`,
    [userId, id],
  );
  if (!result.rowCount) notFound();
}
