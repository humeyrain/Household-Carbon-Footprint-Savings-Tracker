import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import Decimal from "decimal.js";
import app from "../../src/app";
import { getPool } from "../../src/db/pool";
import { getCurrentMonth } from "../../src/utils/calendar";
const enabled = process.env.CARBON_INTEGRATION_TEST === "1";
(enabled ? describe : describe.skip)("Reports and reference / PostgreSQL", () => {
  const a = request.agent(app),
    b = request.agent(app);
  const emails = [0, 1].map(() => `reports-${randomUUID()}@example.invalid`);
  const password = "ReportsPassword-2026";
  const header = { "X-Carbon-Request": "1" };
  const current = getCurrentMonth();
  const [y, m] = current.split("-").map(Number);
  const prior = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const profile = {
    members: 3,
    hasGas: false,
    heatingType: "CENTRAL",
    gasIncludesHeating: false,
    usesElectricHeater: false,
    usesAirConditioner: false,
    hasGarden: false,
  };
  function put(agent: typeof a, path: string, data: unknown) {
    return agent.put(path).set(header).send(data);
  }
  function post(agent: typeof a, path: string, data: unknown) {
    return agent.post(path).set(header).send(data);
  }
  function report(agent: typeof a, month: string) {
    return agent.get("/api/reports/monthly").query({ month });
  }
  let safe = false;
  let expectedTotal: string, expectedPerson: string;
  beforeAll(async () => {
    if (process.env.DB_NAME !== "carbon_tracker_test")
      throw new Error("Explicit test database required");
    const db = await getPool().query("SELECT current_database() AS name");
    if (db.rows[0].name !== "carbon_tracker_test") throw new Error("Unexpected database");
    safe = true;
    for (const [i, agent] of [a, b].entries()) {
      expect((await post(agent, "/api/auth/register", { email: emails[i], password })).status).toBe(
        201,
      );
      expect((await post(agent, "/api/auth/login", { email: emails[i], password })).status).toBe(
        200,
      );
      expect((await put(agent, "/api/household", profile)).status).toBe(200);
    }
    expect((await put(a, "/api/household/months/" + prior, profile)).status).toBe(201);
    expect(
      (await put(a, "/api/household/months/" + current, { ...profile, members: 5 })).status,
    ).toBe(201);
    // Include small values so summing already-rounded components can be detected.
    const e = await post(a, "/api/consumption", {
      month: prior,
      resourceType: "ELECTRICITY",
      quantity: "0.010",
    });
    const w = await post(a, "/api/consumption", {
      month: prior,
      resourceType: "WATER",
      quantity: "0.050",
    });
    expect(e.status).toBe(201);
    expect(w.status).toBe(201);
    const factor = async (id: string) =>
      (await getPool().query("SELECT factor_value FROM public.emission_factors WHERE id=$1", [id]))
        .rows[0].factor_value;
    const precise = Decimal.clone({ precision: 50, rounding: Decimal.ROUND_HALF_UP });
    const total = new precise("0.010")
      .mul(await factor(e.body.data.emissionFactorId))
      .plus(new precise("0.050").mul(await factor(w.body.data.emissionFactorId)));
    expectedTotal = total.toFixed(2);
    expectedPerson = total.div(3).toFixed(2);
    expect(
      (
        await post(a, "/api/consumption", {
          month: current,
          resourceType: "ELECTRICITY",
          quantity: "0",
        })
      ).status,
    ).toBe(201);
  }, 30000);
  afterAll(async () => {
    if (safe) {
      await getPool().query("DELETE FROM public.users WHERE email=ANY($1::text[])", [emails]);
      await getPool().end();
    }
  }, 10000);
  it("protects private reports and validates dates and history range", async () => {
    expect((await request(app).get("/api/reports/monthly").query({ month: prior })).status).toBe(
      401,
    );
    expect((await report(a, "2026-13")).status).toBe(400);
    expect(
      (await a.get("/api/reports/history").query({ endMonth: current, months: 7 })).status,
    ).toBe(400);
    expect(
      (await a.get("/api/reports/history").query({ endMonth: "0001-01", months: 12 })).status,
    ).toBe(400);
  });
  it("returns exact monthly totals and historical member count", async () => {
    const r = await report(a, prior);
    expect(r.status).toBe(200);
    const d = r.body.data;
    expect(d.periodStatus).toBe("CLOSED");
    expect(d.members).toBe(3);
    expect(d.completeness.status).toBe("COMPLETE");
    expect(d.totalEstimatedEmissions).toBe(expectedTotal);
    expect(d.perPersonEstimatedEmissions).toBe(expectedPerson);
    expect(d.resources.find((x: any) => x.resourceType === "NATURAL_GAS")).toMatchObject({
      status: "NOT_APPLICABLE",
      quantity: null,
      estimatedEmissions: "0.00",
    });
    expect(
      d.resources.find((x: any) => x.resourceType === "ELECTRICITY").emissionFactor.version,
    ).toBeTruthy();
  });
  it("preserves zero, missing values and provisional open month", async () => {
    const d = (await report(a, current)).body.data;
    expect(d.periodStatus).toBe("OPEN");
    expect(d.members).toBe(5);
    expect(d.completeness).toEqual({ status: "INCOMPLETE", missingResources: ["WATER"] });
    expect(d.totalEstimatedEmissions).toBeNull();
    expect(d.perPersonEstimatedEmissions).toBeNull();
    expect(d.availableSubtotalEstimatedEmissions).toBe("0.00");
    expect(d.resources.find((x: any) => x.resourceType === "WATER")).toMatchObject({
      status: "MISSING",
      quantity: null,
      estimatedEmissions: null,
    });
  });
  it("does not expose another user's monthly profile or historical records", async () => {
    const d = (await report(b, prior)).body.data;
    expect(d.completeness.status).toBe("MISSING_CONTEXT");
    expect(d.members).toBeNull();
    expect(d.totalEstimatedEmissions).toBeNull();
    expect(d.resources.every((x: any) => x.quantity === null)).toBe(true);
    const h = (await b.get("/api/reports/history").query({ endMonth: current, months: 6 })).body
      .data;
    expect(h.items.every((x: any) => x.completeness === "MISSING_CONTEXT")).toBe(true);
  });
  it("returns exactly six and twelve chronological items including missing months", async () => {
    for (const months of [6, 12]) {
      const r = await a.get("/api/reports/history").query({ endMonth: current, months });
      expect(r.status).toBe(200);
      const items = r.body.data.items;
      expect(items).toHaveLength(months);
      expect(items.map((x: any) => x.month)).toEqual(items.map((x: any) => x.month).sort());
      expect(new Set(items.map((x: any) => x.month)).size).toBe(months);
      expect(items[months - 2].month).toBe(prior);
      expect(items[months - 2].totalEstimatedEmissions).toBe(expectedTotal);
      expect(items[months - 1].month).toBe(current);
      expect(items[months - 1].totalEstimatedEmissions).toBeNull();
      expect(items[0].completeness).toBe("MISSING_CONTEXT");
    }
  });
  it("returns resource quantities, gaps and applicability for both history ranges", async () => {
    for (const months of [6, 12]) {
      const result = await a.get("/api/reports/history").query({ endMonth: current, months });
      expect(result.status).toBe(200);
      const items = result.body.data.items;
      const priorItem = items[months - 2],
        openItem = items[months - 1];
      const resource = (item: any, type: string) =>
        item.resources.find((x: any) => x.resourceType === type);
      expect(resource(priorItem, "ELECTRICITY")).toMatchObject({
        status: "RECORDED",
        quantity: "0.010",
        unit: "kWh",
      });
      expect(resource(priorItem, "WATER")).toMatchObject({
        status: "RECORDED",
        quantity: "0.050",
        unit: "m3",
      });
      expect(resource(priorItem, "NATURAL_GAS")).toMatchObject({
        status: "NOT_APPLICABLE",
        quantity: null,
        unit: "Sm3",
      });
      expect(resource(openItem, "ELECTRICITY")).toMatchObject({
        status: "RECORDED",
        quantity: "0.000",
      });
      expect(resource(openItem, "WATER")).toMatchObject({ status: "MISSING", quantity: null });
      expect(openItem).toMatchObject({
        periodStatus: "OPEN",
        completeness: "INCOMPLETE",
        totalEstimatedEmissions: null,
      });
      expect(
        items[0].resources.every((x: any) => x.status === "MISSING_CONTEXT" && x.quantity === null),
      ).toBe(true);
    }
  });
  it("serves public methodology and never exposes synthetic factors as references", async () => {
    const r = await request(app).get("/api/reference/emission-factors");
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body.data)).toBe(true);
    expect(r.body.data.every((x: any) => !x.version.startsWith("TEST_ONLY_"))).toBe(true);
    expect(
      (await request(app).get("/api/reference/emission-factors").query({ id: "invalid" })).status,
    ).toBe(400);
    expect(
      (await request(app).get("/api/reference/methodology")).body.data.resourceEmission,
    ).toBeTruthy();
  });
});
