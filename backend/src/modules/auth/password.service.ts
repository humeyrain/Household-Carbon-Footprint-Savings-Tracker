import bcrypt from "bcrypt";

const SALT_ROUNDS = 12;

export function validatePassword(
  password: string
): void {
  if (password.length < 8) {
    throw new Error("PASSWORD_TOO_SHORT");
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("PASSWORD_TOO_LONG");
  }
}

export async function hashPassword(
  password: string
): Promise<string> {
  validatePassword(password);

  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  if (Buffer.byteLength(password, "utf8") > 72) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}