import { z } from "zod";
import { getPool } from "../../db/pool";
import { householdProfileSchema } from "./household.validation";

export const monthSchema = z.string().regex(
  /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/
);

const columns = `
  id,
  to_char(month, 'YYYY-MM') AS month,
  members,
  has_gas AS "hasGas",
  heating_type AS "heatingType",
  gas_includes_heating AS "gasIncludesHeating",
  uses_electric_heater AS "usesElectricHeater",
  uses_air_conditioner AS "usesAirConditioner",
  has_garden AS "hasGarden"
`;

export class MonthlyProfileError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

export async function getMonthlyProfile(
  userId: string,
  inputMonth: unknown
) {
  const month = monthSchema.parse(inputMonth);

  const result = await getPool().query(
    `SELECT ${columns}
     FROM public.household_months
     WHERE household_id = (
       SELECT id
       FROM public.households
       WHERE user_id = $1
     )
     AND month = $2::date`,
    [userId, `${month}-01`]
  );

  if (!result.rows[0]) {
    throw new MonthlyProfileError(
      404,
      "MONTH_CONTEXT_NOT_FOUND",
      "Seçilen aya ait hane profili bulunamadı."
    );
  }

  return result.rows[0];
}

export async function saveMonthlyProfile(
  userId: string,
  inputMonth: unknown,
  input: unknown
) {
  const month = monthSchema.parse(inputMonth);
  const profile = householdProfileSchema.parse(input);
  const date = `${month}-01`;

  const client = await getPool().connect();

  try {
    await client.query("BEGIN");

    const householdResult = await client.query(
      `SELECT id, location_id, profile_completed
       FROM public.households
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );

    const household = householdResult.rows[0];

    if (!household) {
      throw new MonthlyProfileError(
        404,
        "HOUSEHOLD_NOT_FOUND",
        "Hane profili bulunamadı."
      );
    }

    if (!household.profile_completed) {
      throw new MonthlyProfileError(
        409,
        "PROFILE_INCOMPLETE",
        "Önce genel hane profilini tamamlayın."
      );
    }

    const existing = await client.query(
      `SELECT id
       FROM public.household_months
       WHERE household_id = $1
       AND month = $2::date
       FOR UPDATE`,
      [household.id, date]
    );

    if (existing.rows[0] && !profile.hasGas) {
      const gasRecord = await client.query(
        `SELECT id
         FROM public.consumption_records
         WHERE household_month_id = $1
         AND resource_type = 'NATURAL_GAS'
         LIMIT 1`,
        [existing.rows[0].id]
      );

      if (gasRecord.rows.length > 0) {
        throw new MonthlyProfileError(
          409,
          "GAS_CONTEXT_CONFLICT",
          "Bu aya ait doğal gaz tüketim kaydı bulunmaktadır."
        );
      }
    }

    const result = await client.query(
      `INSERT INTO public.household_months (
        household_id,
        location_id,
        month,
        members,
        has_gas,
        heating_type,
        gas_includes_heating,
        uses_electric_heater,
        uses_air_conditioner,
        has_garden
      )
      VALUES (
        $1, $2, $3::date, $4, $5,
        $6, $7, $8, $9, $10
      )
      ON CONFLICT (household_id, month)
      DO UPDATE SET
        members = EXCLUDED.members,
        has_gas = EXCLUDED.has_gas,
        heating_type = EXCLUDED.heating_type,
        gas_includes_heating = EXCLUDED.gas_includes_heating,
        uses_electric_heater = EXCLUDED.uses_electric_heater,
        uses_air_conditioner = EXCLUDED.uses_air_conditioner,
        has_garden = EXCLUDED.has_garden
      RETURNING ${columns}`,
      [
        household.id,
        household.location_id,
        date,
        profile.members,
        profile.hasGas,
        profile.heatingType,
        profile.gasIncludesHeating,
        profile.usesElectricHeater,
        profile.usesAirConditioner,
        profile.hasGarden
      ]
    );

    await client.query("COMMIT");

    return {
      created: existing.rows.length === 0,
      profile: result.rows[0]
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}