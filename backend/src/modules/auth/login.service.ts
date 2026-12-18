import { z } from "zod";

import { getPool } from "../../db/pool";

import {
  verifyPassword,
} from "./password.service";

const loginSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .max(254)
    .email(),

  password: z.string()
    .min(1)
    .refine(
      (value) =>
        Buffer.byteLength(value, "utf8") <= 72
    ),
}).strict();

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
}

export async function loginUser(
  input: unknown
) {
  const validated = loginSchema.parse(input);

  const result = await getPool().query<UserRow>(
    `SELECT id, email, password_hash
     FROM public.users
     WHERE email = $1`,
    [validated.email]
  );

  const user = result.rows[0];

  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const passwordMatches = await verifyPassword(
    validated.password,
    user.password_hash
  );

  if (!passwordMatches) {
    throw new Error("INVALID_CREDENTIALS");
  }

  return {
    id: user.id,
    email: user.email,
  };
}