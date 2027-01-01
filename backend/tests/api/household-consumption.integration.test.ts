import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import Decimal from "decimal.js";
import app from "../../src/app";
import { getPool } from "../../src/db/pool";
import { getCurrentMonth } from "../../src/utils/calendar";

const enabled = process.env.CARBON_INTEGRATION_TEST === "1";
const suite = enabled ? describe : describe.skip;
suite("Monthly household and consumption / PostgreSQL", () => {
  const a = request.agent(app);
  const b = request.agent(app);
  const emails = [0, 1].map(() => `integration-${randomUUID()}@example.invalid`);
  const password = "IntegrationPassword-2026";
  const month = getCurrentMonth();
  const base = "/api/household/months/" + month;
  const profile = {
    members: 4,
    hasGas: true,
    heatingType: "NATURAL_GAS",
    gasIncludesHeating: true,
    usesElectricHeater: false,
    usesAirConditioner: false,
    hasGarden: false,
  };
  const noGas = { ...profile, hasGas: false, heatingType: "CENTRAL", gasIncludesHeating: false };
  const header = { "X-Carbon-Request": "1" };
  function put(agent: typeof a, path: string, body: unknown) {
    return agent.put(path).set(header).send(body);
  }
  function post(agent: typeof a, path: string, body: unknown) {
    return agent.post(path).set(header).send(body);
  }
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
    }
  }, 30000);
  afterAll(async () => {
    if (safe) {
      await getPool().query("DELETE FROM public.users WHERE email = ANY($1::text[])", [emails]);
      await getPool().end();
    }
  }, 10000);
  it("rejects unauthenticated and missing mutation header requests", async () => {
    expect((await request(app).get("/api/consumption?month=" + month)).status).toBe(401);
    expect((await a.post("/api/consumption").send({})).status).toBe(403);
  });
  it("requires a completed default profile, validates month, and isolates monthly contexts", async () => {
    expect((await put(a, base, profile)).status).toBe(409);
    expect((await put(a, "/api/household", profile)).status).toBe(200);
    const saved = await a.get("/api/household");
    expect(saved.status).toBe(200);
    expect(saved.body.data.members).toBe(profile.members);
    expect((await put(b, "/api/household", noGas)).status).toBe(200);
    expect((await a.get(base)).status).toBe(404);
    expect((await put(a, "/api/household/months/2026-13", profile)).status).toBe(400);
    expect((await put(a, base, profile)).status).toBe(201);
    expect((await put(a, base, { ...profile, members: 3 })).status).toBe(200);
    expect((await a.get(base)).body.data.members).toBe(3);
    expect((await b.get(base)).status).toBe(404);
    expect((await put(b, base, noGas)).status).toBe(201);
    expect((await put(a, "/api/household", { ...profile, members: 5 })).status).toBe(200);
    expect((await a.get(base)).body.data.members).toBe(3);
  });
  it("validates, computes, isolates, updates and deletes consumption", async () => {
    const path = "/api/consumption";
    const entry = { month, resourceType: "ELECTRICITY", quantity: "250.000" };
    expect((await a.get(path + "?month=" + month)).body.data.completeness.status).toBe(
      "INCOMPLETE",
    );
    expect((await a.get(path + "?month=0001-01")).body.data.completeness.status).toBe(
      "MISSING_CONTEXT",
    );
    expect((await post(a, path, { ...entry, quantity: "-1" })).status).toBe(400);
    expect((await post(a, path, { ...entry, month: "9999-12" })).status).toBe(400);
    expect((await post(b, path, { ...entry, resourceType: "NATURAL_GAS" })).status).toBe(422);
    const created = await post(a, path, entry);
    expect(created.status).toBe(201);
    const id = created.body.data.id;
    const own = await a.get(path + "/" + id);
    expect(own.status).toBe(200);
    expect(own.body.data.id).toBe(id);
    expect(own.body.data.quantity).toBe(entry.quantity);
    const factorId = created.body.data.emissionFactorId;
    const factor = await getPool().query(
      "SELECT factor_value FROM public.emission_factors WHERE id=$1",
      [factorId],
    );
    expect(created.body.data.estimatedEmissions).toBe(
      new Decimal("250").mul(factor.rows[0].factor_value).toFixed(2),
    );
    expect((await post(a, path, entry)).status).toBe(409);
    expect((await b.get(path + "/" + id)).status).toBe(404);
    expect((await put(b, path + "/" + id, { quantity: "5" })).status).toBe(404);
    expect((await b.delete(path + "/" + id).set(header)).status).toBe(404);
    const changed = await put(a, path + "/" + id, { quantity: "0" });
    expect(changed.status).toBe(200);
    expect(changed.body.data.estimatedEmissions).toBe("0.00");
    expect(changed.body.data.emissionFactorId).toBe(factorId);
    expect((await put(a, path + "/" + id, { quantity: "2", resourceType: "WATER" })).status).toBe(
      400,
    );
    expect((await post(a, path, { ...entry, resourceType: "NATURAL_GAS" })).status).toBe(201);
    expect((await put(a, base, noGas)).status).toBe(409);
    expect((await post(a, path, { ...entry, resourceType: "WATER" })).status).toBe(201);
    expect((await a.get(path + "?month=" + month)).body.data.completeness.status).toBe("COMPLETE");
    expect((await a.delete(path + "/" + id).set(header)).status).toBe(204);
    expect((await a.get(path + "/" + id)).status).toBe(404);
    expect(
      (await a.get(path + "?month=" + month)).body.data.completeness.missingResources,
    ).toContain("ELECTRICITY");
  }, 30000);
});
