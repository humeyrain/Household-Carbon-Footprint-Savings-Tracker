import { z } from "zod";
import { getPool } from "../../db/pool";
import { getCurrentMonth } from "../../utils/calendar";
import { calculateMonthlyFootprint, formatEmission } from "../calculation/emission.service";
import type { ResourceType } from "../calculation/calculation.types";
import { evaluateGoal, goalProgress } from "./goal.service";
import { goalSchema } from "./goal.validation";
const monthSchema = z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/);
const bodySchema = z.object({ targetKgCo2e: z.string() }).strict();
const querySchema = z.object({ month: monthSchema }).strict();
export class GoalApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export async function getGoal(userId: string, query: unknown) {
  const { month } = querySchema.parse(query),
    now = getCurrentMonth();
  const periodStatus = month < now ? "CLOSED" : month === now ? "OPEN" : "FUTURE";
  const r = await getPool().query(
    `SELECT m.id,m.members,m.has_gas,g.target_kg_co2e::text AS target,
 c.resource_type AS "resourceType",c.quantity::text AS quantity,f.factor_value::text AS factor
 FROM public.households h JOIN public.household_months m ON m.household_id=h.id
 LEFT JOIN public.goals g ON g.household_month_id=m.id LEFT JOIN public.consumption_records c ON c.household_month_id=m.id
 LEFT JOIN public.emission_factors f ON f.id=c.emission_factor_id WHERE h.user_id=$1 AND m.month=$2::date`,
    [userId, month + "-01"],
  );
  const head = r.rows[0];
  const total = head
    ? calculateMonthlyFootprint({
        members: head.members,
        hasGas: head.has_gas,
        records: r.rows
          .filter((x) => x.resourceType !== null)
          .map((x) => ({
            resourceType: x.resourceType as ResourceType,
            quantity: x.quantity,
            factor: x.factor,
          })),
      })
    : null;
  const target = head?.target ?? null;
  return {
    month,
    targetKgCo2e: target,
    currentEstimatedEmissions: formatEmission(total?.totalKgCo2e ?? null),
    progress: goalProgress(target, total?.totalKgCo2e ?? null),
    status: evaluateGoal({
      targetKgCo2e: target,
      totalKgCo2e: total?.totalKgCo2e ?? null,
      isComplete: total?.isComplete ?? false,
      isClosedMonth: periodStatus === "CLOSED",
    }),
    periodStatus,
    consumptionCompleteness: !head
      ? "MISSING_CONTEXT"
      : total?.isComplete
        ? "COMPLETE"
        : "INCOMPLETE",
  };
}
export async function saveGoal(userId: string, inputMonth: unknown, input: unknown) {
  const month = monthSchema.parse(inputMonth),
    body = bodySchema.parse(input);
  if (month < getCurrentMonth())
    throw new GoalApiError(409, "GOAL_PERIOD_CLOSED", "Geçmiş ayın hedefi değiştirilemez.");
  const validated = goalSchema.parse({ month, ...body });
  const c = await getPool().connect();
  try {
    await c.query("BEGIN");
    const h = (
      await c.query(
        "SELECT id,profile_completed FROM public.households WHERE user_id=$1 FOR UPDATE",
        [userId],
      )
    ).rows[0];
    if (!h?.profile_completed)
      throw new GoalApiError(409, "PROFILE_INCOMPLETE", "Önce genel hane profilini tamamlayın.");
    const m = (
      await c.query(
        "SELECT id FROM public.household_months WHERE household_id=$1 AND month=$2::date FOR UPDATE",
        [h.id, month + "-01"],
      )
    ).rows[0];
    if (!m)
      throw new GoalApiError(
        409,
        "MONTH_CONTEXT_REQUIRED",
        "Önce seçilen ayın hane profilini onaylayın.",
      );
    const prior = await c.query("SELECT id FROM public.goals WHERE household_month_id=$1", [m.id]);
    if (month < getCurrentMonth())
      throw new GoalApiError(409, "GOAL_PERIOD_CLOSED", "Geçmiş ayın hedefi değiştirilemez.");
    await c.query(
      `INSERT INTO public.goals(household_month_id,target_kg_co2e) VALUES($1,$2)
   ON CONFLICT(household_month_id) DO UPDATE SET target_kg_co2e=EXCLUDED.target_kg_co2e`,
      [m.id, validated.targetKgCo2e],
    );
    await c.query("COMMIT");
    return { created: !prior.rowCount };
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
