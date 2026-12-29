import "dotenv/config";
import app from "./app";
import { getPool } from "./db/pool";

const PORT = Number(process.env.PORT ?? 3000);

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    const origin = new URL(process.env.APP_ORIGIN ?? "");
    if (origin.protocol !== "https:" || origin.origin !== process.env.APP_ORIGIN) {
      throw new Error("APP_ORIGIN must be an HTTPS origin.");
    }
  }
  if (process.env.DB_NAME !== "carbon_tracker") {
    throw new Error("Application server requires carbon_tracker database.");
  }

  if (
    process.env.NODE_ENV === "test" ||
    process.env.CARBON_INTEGRATION_TEST === "1" ||
    process.env.CARBON_LIVE_WEATHER === "1"
  ) {
    throw new Error("Test environment cannot start the application server.");
  }

  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error("Invalid server port.");
  }

  const result = await getPool().query("SELECT current_database() AS database");

  const database = result.rows[0]?.database;

  if (database !== "carbon_tracker") {
    throw new Error("Unexpected database connection.");
  }

  console.log(`Database: ${database}`);
  console.log(`Environment: ${process.env.NODE_ENV ?? "development"}`);

  const server = app.listen(PORT, "127.0.0.1", () => {
    console.log(`Backend running at http://127.0.0.1:${PORT}`);
  });

  server.on("error", () => {
    console.error("Backend could not start.");
    process.exit(1);
  });
}

startServer().catch((error: unknown) => {
  console.error("Startup failed:", error instanceof Error ? error.message : "Unknown error");
  process.exit(1);
});
