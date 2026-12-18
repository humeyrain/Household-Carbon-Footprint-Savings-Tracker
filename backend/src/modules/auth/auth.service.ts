import { getPool } from "../../db/pool";

import {
  registrationSchema,
} from "./auth.validation";

import {
  hashPassword,
} from "./password.service";

export interface RegisteredUser {
  id: string;
  email: string;
}

export async function registerUser(
  input: unknown
): Promise<RegisteredUser> {
  const validated =
    registrationSchema.parse(input);

  const passwordHash =
    await hashPassword(validated.password);

  const client = await getPool().connect();

  try {
    await client.query("BEGIN");

    const location = await client.query<{
      id: string;
    }>(
      `SELECT id
       FROM public.weather_locations
       WHERE location_code = $1
       AND is_active = TRUE`,
      ["ERZURUM_CENTER"]
    );

    if (location.rows.length !== 1) {
      throw new Error(
        "REFERENCE_LOCATION_UNAVAILABLE"
      );
    }

    const userResult =
      await client.query<RegisteredUser>(
        `INSERT INTO public.users (
           email,
           password_hash
         )
         VALUES ($1, $2)
         RETURNING id, email`,
        [validated.email, passwordHash]
      );

    const user = userResult.rows[0];

    await client.query(
      `INSERT INTO public.households (
         user_id,
         location_id
       )
       VALUES ($1, $2)`,
      [user.id, location.rows[0].id]
    );

    await client.query("COMMIT");

    return user;

  } catch (error) {
    await client.query("ROLLBACK");

    throw error;

  } finally {
    client.release();
  }
}