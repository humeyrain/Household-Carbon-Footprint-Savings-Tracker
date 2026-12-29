import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import app from "../../src/app";
import { getPool } from "../../src/db/pool";
import { getCurrentMonth } from "../../src/utils/calendar";
const enabled = process.env.CARBON_INTEGRATION_TEST === "1";
(enabled ? describe : describe.skip)("Advice, goals and savings / PostgreSQL", () => {
  const a = request.agent(app),
    b = request.agent(app),
    emails = [0, 1].map(() => `decision-${randomUUID()}@example.invalid`);
  const password = "DecisionIntegration-2026",
    header = { "X-Carbon-Request": "1" },
    current = getCurrentMonth();
  const shift = (delta: number) => {
    const [y, m] = current.split("-").map(Number),
      n = y * 12 + m - 1 + delta;
    return (
      String(Math.floor(n / 12)).padStart(4, "0") + "-" + String((n % 12) + 1).padStart(2, "0")
    );
  };
  const prior = shift(-1),
    older = shift(-2),
    future = shift(1);
  const profile = {
    members: 4,
    hasGas: false,
    heatingType: "CENTRAL",
    gasIncludesHeating: false,
    usesElectricHeater: false,
    usesAirConditioner: false,
    hasGarden: false,
  };
  const put = (agent: typeof a, path: string, data: unknown) =>
    agent.put(path).set(header).send(data);
  const post = (agent: typeof a, path: string, data: unknown) =>
    agent.post(path).set(header).send(data);
  let safe = false;
  beforeAll(async () => {
    if (process.env.DB_NAME !== "carbon_tracker_test")
      throw new Error("Explicit test database required");
    const db = await getPool().query("SELECT current_database() AS name");
    if (db.rows[0].name !== "carbon_tracker_test") throw new Error("Wrong database");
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
    for (const month of [prior, older, current])
      expect((await put(a, "/api/household/months/" + month, profile)).status).toBe(201);
    for (const [month, q] of [
      [prior, "130"],
      [older, "100"],
    ]) {
      expect(
        (await post(a, "/api/consumption", { month, resourceType: "ELECTRICITY", quantity: q }))
          .status,
      ).toBe(201);
      expect(
        (await post(a, "/api/consumption", { month, resourceType: "WATER", quantity: "10" }))
          .status,
      ).toBe(201);
    }
  }, 30000);
  afterAll(async () => {
    if (safe) {
      await getPool().query("DELETE FROM public.users WHERE email=ANY($1::text[])", [emails]);
      await getPool().end();
    }
  }, 10000);
  it("requires authorization for advice, goals and savings", async () => {
    for (const path of ["/api/advice", "/api/goals", "/api/reports/savings"])
      expect((await request(app).get(path).query({ month: prior })).status).toBe(401);
    expect((await request(app).get("/api/advice/forecast")).status).toBe(401);
  });
  it("creates and updates open goals, rejects invalid and closed goals, confirms monthly context", async () => {
    expect((await a.get("/api/goals").query({ month: current })).body.data.status).toBe("NO_GOAL");
    expect((await put(a, "/api/goals/" + current, { targetKgCo2e: "0" })).status).toBe(400);
    expect((await put(a, "/api/goals/" + prior, { targetKgCo2e: "12" })).status).toBe(409);
    expect((await put(a, "/api/goals/" + future, { targetKgCo2e: "12" })).status).toBe(409);
    expect((await put(a, "/api/goals/" + current, { targetKgCo2e: "100" })).status).toBe(201);
    const change = await put(a, "/api/goals/" + current, { targetKgCo2e: "120" });
    expect(change.status).toBe(200);
    expect(change.body.data.status).toBe("PENDING");
    expect((await b.get("/api/goals").query({ month: current })).body.data.status).toBe("NO_GOAL");
  });
  it("creates and updates future goals after explicit monthly profile confirmation, without permitting consumption", async () => {
    const missing = await a.get("/api/goals").query({ month: future });
    expect(missing.status).toBe(200);
    expect(missing.body.data).toMatchObject({
      periodStatus: "FUTURE",
      status: "NO_GOAL",
      consumptionCompleteness: "MISSING_CONTEXT",
    });
    expect((await put(a, "/api/goals/" + future, { targetKgCo2e: "100" })).body.error.code).toBe(
      "MONTH_CONTEXT_REQUIRED",
    );
    expect((await put(a, "/api/household/months/" + future, profile)).status).toBe(201);
    const created = await put(a, "/api/goals/" + future, { targetKgCo2e: "100" });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      periodStatus: "FUTURE",
      status: "PENDING",
      consumptionCompleteness: "INCOMPLETE",
      currentEstimatedEmissions: null,
    });
    const updated = await put(a, "/api/goals/" + future, { targetKgCo2e: "125.125" });
    expect(updated.status).toBe(200);
    expect(Number(updated.body.data.targetKgCo2e)).toBe(125.125);
    const read = await a.get("/api/goals").query({ month: future });
    expect(read.body.data).toEqual(updated.body.data);
    expect(
      (
        await post(a, "/api/consumption", {
          month: future,
          resourceType: "ELECTRICITY",
          quantity: "10",
        })
      ).status,
    ).toBe(400);
    expect((await b.get("/api/goals").query({ month: future })).body.data).toMatchObject({
      status: "NO_GOAL",
      consumptionCompleteness: "MISSING_CONTEXT",
    });
    expect((await b.get("/api/household/months/" + future)).status).toBe(404);
    const count = await getPool().query(
      `SELECT count(*)::int AS count FROM public.goals g
    JOIN public.household_months m ON m.id=g.household_month_id
    JOIN public.households h ON h.id=m.household_id JOIN public.users u ON u.id=h.user_id
    WHERE u.email=$1 AND m.month=$2::date`,
      [emails[0], future + "-01"],
    );
    expect(count.rows[0].count).toBe(1);
  });
  it("derives historical goal status from full actual stored emissions", async () => {
    const m = await getPool().query(
      `SELECT m.id FROM public.household_months m JOIN public.households h ON h.id=m.household_id
   JOIN public.users u ON u.id=h.user_id WHERE u.email=$1 AND m.month=$2::date`,
      [emails[0], prior + "-01"],
    );
    const id = m.rows[0].id;
    await getPool().query(
      "INSERT INTO public.goals(household_month_id,target_kg_co2e) VALUES($1,0.001)",
      [id],
    );
    expect((await a.get("/api/goals").query({ month: prior })).body.data.status).toBe("EXCEEDED");
    await getPool().query(
      "UPDATE public.goals SET target_kg_co2e=999999 WHERE household_month_id=$1",
      [id],
    );
    expect((await a.get("/api/goals").query({ month: prior })).body.data.status).toBe("MET");
  });
  it("returns personalized historical decisions without revealing another household", async () => {
    const r = await a.get("/api/advice").query({ month: prior });
    expect(r.status).toBe(200);
    expect(r.body.data.decisions.some((d: any) => d.ruleId === "EL-04")).toBe(true);
    expect(r.body.data.decisions.some((d: any) => d.ruleId === "NG-10")).toBe(true);
    expect(
      r.body.data.recommendations.some((d: any) => d.recommendationId.startsWith("GAS-")),
    ).toBe(false);
    const other = await b.get("/api/advice").query({ month: prior });
    expect(other.status).toBe(200);
    expect(other.body.data.decisions.some((d: any) => d.ruleId === "EL-04")).toBe(false);
  });
  it("reports negative observed savings and common emissions baseline for the owner only", async () => {
    const r = await a.get("/api/reports/savings").query({ month: prior });
    expect(r.status).toBe(200);
    expect(
      r.body.data.resources.find((x: any) => x.resourceType === "ELECTRICITY")
        .householdObservedReduction,
    ).toBe("-30");
    expect(r.body.data.combinedBaselineMonths).toEqual([older]);
    expect(
      (await b.get("/api/reports/savings").query({ month: prior })).body.data
        .combinedEstimatedEmissionReduction,
    ).toBeNull();
  });
});
