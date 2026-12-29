import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../../src/app";
import { getPool } from "../../src/db/pool";
import { getCurrentMonth } from "../../src/utils/calendar";

describe.runIf(process.env.CARBON_INTEGRATION_TEST === "1")("Account deletion / PostgreSQL", () => {
  it("rejects unsafe requests, cascades private records and invalidates every session", async () => {
    if (process.env.DB_NAME !== "carbon_tracker_test") throw new Error("Test database required");
    const pool = getPool();
    const emails = [0, 1].map(() => `delete-${randomUUID()}@example.invalid`);
    const password = "DeletionIntegration123!";
    const a = request.agent(app),
      second = request.agent(app),
      b = request.agent(app);
    const header = { "X-Carbon-Request": "1" };
    const valid = { password, confirmDeletion: true };
    const month = getCurrentMonth();
    const profile = {
      members: 3,
      hasGas: true,
      heatingType: "NATURAL_GAS",
      gasIncludesHeating: true,
      usesElectricHeater: false,
      usesAirConditioner: false,
      hasGarden: false,
    };
    let safe = false;
    try {
      expect((await pool.query("SELECT current_database() AS name")).rows[0].name).toBe(
        "carbon_tracker_test",
      );
      safe = true;
      expect((await request(app).delete("/api/auth/account").set(header).send(valid)).status).toBe(
        401,
      );
      const ids: string[] = [];
      for (const [i, agent] of [a, b].entries()) {
        const reg = await agent
          .post("/api/auth/register")
          .set(header)
          .send({ email: emails[i], password });
        expect(reg.status).toBe(201);
        ids.push(reg.body.data.id);
        expect(
          (await agent.post("/api/auth/login").set(header).send({ email: emails[i], password }))
            .status,
        ).toBe(200);
        expect((await agent.put("/api/household").set(header).send(profile)).status).toBe(200);
        expect(
          (
            await agent
              .put("/api/household/months/" + month)
              .set(header)
              .send(profile)
          ).status,
        ).toBe(201);
        expect(
          (
            await agent
              .post("/api/consumption")
              .set(header)
              .send({ month, resourceType: "ELECTRICITY", quantity: "100" })
          ).status,
        ).toBe(201);
        expect(
          (
            await agent
              .put("/api/goals/" + month)
              .set(header)
              .send({ targetKgCo2e: "400" })
          ).status,
        ).toBe(201);
      }
      expect(
        (await second.post("/api/auth/login").set(header).send({ email: emails[0], password }))
          .status,
      ).toBe(200);
      const privateIds = await pool.query(
        `SELECT h.id AS household_id,m.id AS month_id
        FROM public.households h JOIN public.household_months m ON m.household_id=h.id WHERE h.user_id=$1`,
        [ids[0]],
      );
      const { household_id, month_id } = privateIds.rows[0];
      const references = async () =>
        (
          await pool.query(`SELECT
        (SELECT array_agg(id ORDER BY id) FROM public.emission_factors) AS factors,
        (SELECT array_agg(id ORDER BY id) FROM public.weather_locations) AS locations`)
        ).rows[0];
      const before = await references();
      expect((await a.delete("/api/auth/account").send(valid)).status).toBe(403);
      expect(
        (
          await a
            .delete("/api/auth/account")
            .set(header)
            .set("Origin", "https://foreign.invalid")
            .send(valid)
        ).status,
      ).toBe(403);
      expect((await a.delete("/api/auth/account").set(header).send({ password })).status).toBe(400);
      expect(
        (
          await a
            .delete("/api/auth/account")
            .set(header)
            .send({ ...valid, password: "wrong" })
        ).status,
      ).toBe(401);
      expect(
        (
          await a
            .delete("/api/auth/account")
            .set(header)
            .send({ ...valid, userId: ids[1] })
        ).status,
      ).toBe(400);
      expect((await a.get("/api/auth/me")).status).toBe(200);
      const deleted = await a.delete("/api/auth/account").set(header).send(valid);
      expect(deleted.status).toBe(204);
      expect(deleted.text).toBe("");
      expect(String(deleted.headers["set-cookie"])).toContain("carbon.sid=;");
      expect((await a.get("/api/auth/me")).status).toBe(401);
      expect((await second.get("/api/auth/me")).status).toBe(401);
      expect((await second.get("/api/household")).status).toBe(401);
      expect(
        (await a.post("/api/auth/login").set(header).send({ email: emails[0], password })).status,
      ).toBe(401);
      for (const [table, column, id] of [
        ["users", "id", ids[0]],
        ["households", "id", household_id],
        ["household_months", "id", month_id],
        ["consumption_records", "household_month_id", month_id],
        ["goals", "household_month_id", month_id],
        ["sessions", "user_id", ids[0]],
      ]) {
        expect(
          (await pool.query(`SELECT 1 FROM public.${table} WHERE ${column}=$1`, [id])).rowCount,
        ).toBe(0);
      }
      expect((await b.get("/api/auth/me")).status).toBe(200);
      expect((await b.get("/api/consumption?month=" + month)).status).toBe(200);
      expect((await b.get("/api/goals?month=" + month)).status).toBe(200);
      expect(await references()).toEqual(before);
    } finally {
      try {
        if (safe)
          await pool.query("DELETE FROM public.users WHERE email=ANY($1::text[])", [emails]);
      } finally {
        await pool.end();
      }
    }
  }, 60000);
});
