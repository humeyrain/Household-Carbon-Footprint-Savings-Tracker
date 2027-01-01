import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import app from "../../src/app";
import { getPool } from "../../src/db/pool";

const enabled =
  process.env.CARBON_INTEGRATION_TEST === "1" && process.env.CARBON_LIVE_WEATHER === "1";
(enabled ? describe : describe.skip)("Live Open-Meteo / test database", () => {
  const agent = request.agent(app),
    email = `weather-live-${randomUUID()}@example.invalid`,
    password = "WeatherLiveTest-2026",
    header = { "X-Carbon-Request": "1" };
  let safe = false;
  beforeAll(async () => {
    if (process.env.DB_NAME !== "carbon_tracker_test") throw new Error("Test database required");
    const db = await getPool().query("SELECT current_database() AS name");
    if (db.rows[0].name !== "carbon_tracker_test") throw new Error("Wrong database");
    safe = true;
    expect(
      (await agent.post("/api/auth/register").set(header).send({ email, password })).status,
    ).toBe(201);
    expect((await agent.post("/api/auth/login").set(header).send({ email, password })).status).toBe(
      200,
    );
  }, 30000);
  afterAll(async () => {
    if (safe) {
      await getPool().query("DELETE FROM public.users WHERE email=$1", [email]);
      await getPool().end();
    }
  }, 10000);
  it("checks database readiness", async () => {
    const r = await agent.get("/api/health/ready");
    expect(r.status).toBe(200);
    expect(r.body.data.status).toBe("READY");
  });
  it("retrieves actual Erzurum historical meteorology", async () => {
    const r = await agent.get("/api/weather/monthly").query({ month: "2025-01" });
    console.log(
      "Historic weather:",
      r.body.data?.availability,
      "days:",
      r.body.data?.availableDays,
      "HDD:",
      r.body.data?.totalHdd,
    );
    expect(r.status).toBe(200);
    expect(["AVAILABLE", "PARTIAL"]).toContain(r.body.data.availability);
    expect(r.body.data.availableDays).toBeGreaterThan(0);
  }, 20000);
  it("retrieves current three-day regional forecast", async () => {
    const r = await agent.get("/api/weather/forecast");
    console.log("Forecast:", r.body.data?.availability, "days:", r.body.data?.days?.length);
    expect(r.status).toBe(200);
    expect(["AVAILABLE", "PARTIAL"]).toContain(r.body.data.availability);
    expect(r.body.data.days).toHaveLength(3);
    expect(r.body.data.hours).toHaveLength(72);
  }, 20000);
  it("returns separate forecast recommendations", async () => {
    const r = await agent.get("/api/advice/forecast");
    expect(r.status).toBe(200);
    expect(["AVAILABLE", "PARTIAL"]).toContain(r.body.data.availability);
    expect(Array.isArray(r.body.data.recommendations)).toBe(true);
  }, 20000);
});
