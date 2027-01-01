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
  it("validates current provider data without modifying the shared cache", async () => {
    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=39.9&longitude=41.27&timezone=Europe%2FIstanbul&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm&daily=temperature_2m_mean%2Ctemperature_2m_min%2Ctemperature_2m_max%2Cprecipitation_sum%2Crain_sum%2Csnowfall_sum%2Cwind_speed_10m_max%2Cdaylight_duration&forecast_days=3&current=temperature_2m%2Cprecipitation%2Cwind_speed_10m&hourly=temperature_2m%2Cprecipitation%2Crain%2Csnowfall%2Cwind_speed_10m",
      { signal: AbortSignal.timeout(15000) },
    );
    expect(response.ok).toBe(true);
    const raw = (await response.json()) as { hourly: { time: string[] } };
    const cache = async () =>
      (
        await getPool().query(
          "SELECT fetched_at,expires_at,payload FROM public.weather_forecast_cache ORDER BY location_id",
        )
      ).rows;
    const before = await cache();
    const path = "/api/weather/forecast/preview";
    expect((await request(app).post(path).set(header).send(raw)).status).toBe(401);
    expect((await agent.post(path).send(raw)).status).toBe(403);
    const r = await agent.post(path).set(header).send(raw);
    expect(r.status).toBe(200);
    expect(r.body.data.days).toHaveLength(3);
    expect(r.body.data.hours).toHaveLength(72);
    const a = await agent
      .post(path + "?view=advice")
      .set(header)
      .send(raw);
    expect(a.status).toBe(200);
    expect(Array.isArray(a.body.data.recommendations)).toBe(true);
    expect(
      (
        await agent
          .post(path)
          .set(header)
          .send({ ...raw, timezone: "UTC" })
      ).status,
    ).toBe(422);
    expect(
      (
        await agent
          .post(path)
          .set(header)
          .send({ ...raw, current: { time: "1990-01-01T00:00" } })
      ).status,
    ).toBe(422);
    raw.hourly.time.pop();
    expect((await agent.post(path).set(header).send(raw)).status).toBe(422);
    expect(await cache()).toEqual(before);
  }, 30000);
});
