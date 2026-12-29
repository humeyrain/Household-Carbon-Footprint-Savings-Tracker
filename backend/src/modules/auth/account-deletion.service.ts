import { getPool } from "../../db/pool";
import { accountDeletionSchema } from "./auth.validation";
import { verifyPassword } from "./password.service";

export async function deleteAccount(userId: string, input: unknown): Promise<void> {
  const { password } = accountDeletionSchema.parse(input);
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{ password_hash: string }>(
      "SELECT password_hash FROM public.users WHERE id = $1 FOR UPDATE",
      [userId],
    );
    const user = result.rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      throw new Error("INVALID_CREDENTIALS");
    }
    // Foreign-key cascades remove only this user's private records and sessions.
    await client.query("DELETE FROM public.users WHERE id = $1", [userId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
