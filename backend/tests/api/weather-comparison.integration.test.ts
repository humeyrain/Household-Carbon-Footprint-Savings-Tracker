import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import app from "../../src/app";
import { getPool } from "../../src/db/pool";
import { getCurrentMonth } from "../../src/utils/calendar";
import { dayRange, DAILY_FIELDS, fields, REGION } from "../../src/modules/weather/weather-data";
const enabled = process.env.CARBON_INTEGRATION_TEST === "1";
(enabled ? describe : describe.skip)("Weather archive and comparison / PostgreSQL", () => {
  const email = `weather-${randomUUID()}@example.invalid`,
    agent = request.agent(app),
    month = "1998-02";
  const header = { "X-Carbon-Request": "1" },
    password = "WeatherIntegration-2026";
  let safe = false,
    ownedWeather = false,
    id: string;
  const current = getCurrentMonth(),
    [y, m] = current.split("-").map(Number);
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const earlier = prev.endsWith("-01")
    ? `${Number(prev.slice(0, 4)) - 1}-12`
    : `${prev.slice(0, 4)}-${String(Number(prev.slice(5)) - 1).padStart(2, "0")}`;
  const profile = {
    members: 4,
    hasGas: true,
    heatingType: "NATURAL_GAS",
    gasIncludesHeating: true,
    usesElectricHeater: false,
    usesAirConditioner: false,
    hasGarden: false,
  };
  const put = (path: string, data: unknown) => agent.put(path).set(header).send(data);
  const post = (path: string, data: unknown) => agent.post(path).set(header).send(data);
  beforeAll(async () => {
    if (process.env.DB_NAME !== "carbon_tracker_test")
      throw new Error("Explicit test database required");
    const db = await getPool().query("SELECT current_database() AS name");
    if (db.rows[0].name !== "carbon_tracker_test") throw new Error("Wrong database");
    safe = true;
    id = (
      await getPool().query(
        "SELECT id FROM public.weather_locations WHERE location_code='ERZURUM_CENTER'",
      )
    ).rows[0].id;
    const existing = await getPool().query(
      "SELECT (SELECT count(*) FROM public.weather_monthly WHERE location_id=$1 AND month='1998-02-01')+(SELECT count(*) FROM public.weather_daily WHERE location_id=$1 AND weather_date BETWEEN '1998-02-01' AND '1998-02-28') AS count",
      [id],
    );
    if (Number(existing.rows[0].count) !== 0)
      throw new Error("Archive fixture dates already occupied; no cached data changed");
    ownedWeather = true;
    expect((await post("/api/auth/register", { email, password })).status).toBe(201);
    expect((await post("/api/auth/login", { email, password })).status).toBe(200);
    expect((await put("/api/household", profile)).status).toBe(200);
    for (const d of [prev, earlier])
      expect((await put("/api/household/months/" + d, profile)).status).toBe(201);
    expect(
      (
        await post("/api/consumption", {
          month: prev,
          resourceType: "NATURAL_GAS",
          quantity: "130",
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await post("/api/consumption", {
          month: earlier,
          resourceType: "NATURAL_GAS",
          quantity: "100",
        })
      ).status,
    ).toBe(201);
  }, 30000);
  afterAll(async () => {
    vi.unstubAllGlobals();
    if (safe) {
      if (ownedWeather) {
        await getPool().query(
          "DELETE FROM public.weather_daily WHERE location_id=$1 AND weather_date BETWEEN '1998-02-01' AND '1998-02-28'",
          [id],
        );
        await getPool().query(
          "DELETE FROM public.weather_monthly WHERE location_id=$1 AND month='1998-02-01'",
          [id],
        );
      }
      await getPool().query("DELETE FROM public.users WHERE email=$1", [email]);
      await getPool().end();
    }
  }, 10000);
  it("protects weather and comparison endpoints and validates inputs", async () => {
    expect((await request(app).get("/api/weather/monthly").query({ month })).status).toBe(401);
    expect(
      (
        await request(app)
          .get("/api/reports/comparison")
          .query({ month: prev, resourceType: "NATURAL_GAS" })
      ).status,
    ).toBe(401);
    expect((await agent.get("/api/weather/monthly").query({ month: "2026-13" })).status).toBe(400);
  });
  it("fetches, validates, persists and reuses historical weather without a second provider call", async () => {
    const dates = dayRange("1998-02-01", "1998-02-28"),
      daily: Record<string, unknown> = { time: dates };
    for (const key of fields)
      daily[key] = dates.map(() =>
        key === "temperature_2m_mean"
          ? -2
          : key === "temperature_2m_min"
            ? -5
            : key === "temperature_2m_max"
              ? 1
              : key === "daylight_duration"
                ? 30000
                : 1,
      );
    const mock = vi.fn(async (input: URL) => {
      expect(input.hostname).toBe("archive-api.open-meteo.com");
      expect(input.searchParams.get("models")).toBe("era5");
      return new Response(
        JSON.stringify({
          latitude: REGION.latitude,
          longitude: REGION.longitude,
          timezone: REGION.timezone,
          daily_units: { time: "iso8601", ...DAILY_FIELDS },
          daily,
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", mock);
    try {
      const r = await agent.get("/api/weather/monthly").query({ month });
      expect(r.status).toBe(200);
      expect(r.body.data.availability).toBe("AVAILABLE");
      expect(r.body.data.totalHdd).toBe("560.00");
      expect(
        Number(
          (
            await getPool().query(
              "SELECT count(*) FROM public.weather_daily WHERE location_id=$1 AND weather_date BETWEEN '1998-02-01' AND '1998-02-28'",
              [id],
            )
          ).rows[0].count,
        ),
      ).toBe(28);
      expect(
        (await agent.get("/api/weather/monthly").query({ month })).body.data.availability,
      ).toBe("AVAILABLE");
      expect(mock).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  }, 15000);
  it("compares real stored quantities without claiming a weather explanation", async () => {
    const r = await agent
      .get("/api/reports/comparison")
      .query({ month: prev, resourceType: "NATURAL_GAS" });
    expect(r.status).toBe(200);
    expect(r.body.data.primaryComparison.baselineType).toBe("PREVIOUS_MONTH");
    expect(r.body.data.primaryComparison.percentageChange).toBe("30");
  });
});
