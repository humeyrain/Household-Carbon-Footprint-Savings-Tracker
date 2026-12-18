import "dotenv/config";
import { Pool } from "pg";

let pool: Pool | undefined;

export function getPool(): Pool {
  if (pool) {
    return pool;
  }

  const host = process.env.DB_HOST;
  const database = process.env.DB_NAME;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;
  const port = Number(process.env.DB_PORT ?? 5432);

  if (!host || !database || !user || !password) {
    throw new Error(
      "Database configuration is incomplete."
    );
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid database port.");
  }

  pool = new Pool({
    host,
    port,
    database,
    user,
    password,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    statement_timeout: 5000,
  });

  pool.on("error", () => {
    console.error("Unexpected database connection error.");
  });

  return pool;
}

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const result = await getPool().query(
      "SELECT 1 AS connected"
    );

    return result.rows[0]?.connected === 1;
  } catch {
    return false;
  }
}