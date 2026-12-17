import { getPool } from "../../db/pool";

import {
  householdProfileSchema,
} from "./household.validation";

const profileColumns = `
  id,
  default_members AS "members",
  default_has_gas AS "hasGas",
  default_heating_type AS "heatingType",
  default_gas_includes_heating AS "gasIncludesHeating",
  default_uses_electric_heater AS "usesElectricHeater",
  default_uses_air_conditioner AS "usesAirConditioner",
  default_has_garden AS "hasGarden",
  profile_completed AS "profileCompleted"
`;

export async function getHouseholdProfile(
  userId: string
) {
  const result = await getPool().query(
    `SELECT ${profileColumns}
     FROM public.households
     WHERE user_id = $1`,
    [userId]
  );

  if (!result.rows[0]) {
    throw new Error("HOUSEHOLD_NOT_FOUND");
  }

  return result.rows[0];
}

export async function updateHouseholdProfile(
  userId: string,
  input: unknown
) {
  const profile =
    householdProfileSchema.parse(input);

  const result = await getPool().query(
    `UPDATE public.households
     SET
       default_members = $2,
       default_has_gas = $3,
       default_heating_type = $4,
       default_gas_includes_heating = $5,
       default_uses_electric_heater = $6,
       default_uses_air_conditioner = $7,
       default_has_garden = $8,
       profile_completed = TRUE
     WHERE user_id = $1
     RETURNING ${profileColumns}`,
    [
      userId,
      profile.members,
      profile.hasGas,
      profile.heatingType,
      profile.gasIncludesHeating,
      profile.usesElectricHeater,
      profile.usesAirConditioner,
      profile.hasGarden,
    ]
  );

  if (!result.rows[0]) {
    throw new Error("HOUSEHOLD_NOT_FOUND");
  }

  return result.rows[0];
}