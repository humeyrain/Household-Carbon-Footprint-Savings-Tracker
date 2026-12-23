import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app";
import { getPool } from "../../src/db/pool";

const enabled =
  process.env.CARBON_INTEGRATION_TEST === "1";

describe.runIf(enabled)("Authentication integration", () => {
  it("registers, authenticates and logs out a user", async () => {
    if (process.env.DB_NAME !== "carbon_tracker_test") {
      throw new Error("Integration tests require carbon_tracker_test");
    }

    const pool = getPool();
    const email = `auth-${randomUUID()}@example.invalid`;
    const password = "IntegrationTestPassword123!";
    const agent = request.agent(app);

    let verifiedTestDatabase = false;

    try {
      const database = await pool.query(
        "SELECT current_database() AS name"
      );

      expect(database.rows[0].name)
        .toBe("carbon_tracker_test");

      verifiedTestDatabase = true;

      const anonymous = await agent.get("/api/auth/me");

      expect(anonymous.status).toBe(401);

      const registration = await agent
        .post("/api/auth/register")
        .set("X-Carbon-Request", "1")
        .send({ email, password });

      expect(registration.status).toBe(201);
      expect(registration.body.success).toBe(true);
      expect(registration.body.data.email).toBe(email);
      expect(registration.body.data.password_hash)
        .toBeUndefined();

      const userId = registration.body.data.id;

      expect(userId).toBeTruthy();

      const storedUser = await pool.query(
        `SELECT password_hash
         FROM public.users
         WHERE id = $1`,
        [userId]
      );

      expect(storedUser.rows).toHaveLength(1);

      expect(storedUser.rows[0].password_hash)
        .not.toBe(password);

      const household = await pool.query(
        `SELECT id
         FROM public.households
         WHERE user_id = $1`,
        [userId]
      );

      expect(household.rows).toHaveLength(1);

      const invalidLogin = await agent
        .post("/api/auth/login")
        .set("X-Carbon-Request", "1")
        .send({
          email,
          password: "IncorrectPassword123!"
        });

      expect(invalidLogin.status).toBe(401);

      const login = await agent
        .post("/api/auth/login")
        .set("X-Carbon-Request", "1")
        .send({ email, password });

      expect(login.status).toBe(200);
      expect(login.body.success).toBe(true);

      const cookies = String(login.headers["set-cookie"]);

      expect(cookies).toMatch(/HttpOnly/i);
      expect(cookies).toMatch(/SameSite=Lax/i);

      const currentUser = await agent
        .get("/api/auth/me");

      expect(currentUser.status).toBe(200);
      expect(currentUser.body.data.email).toBe(email);

      const logout = await agent
        .post("/api/auth/logout")
        .set("X-Carbon-Request", "1");

      expect(logout.status).toBe(200);

      const afterLogout = await agent
        .get("/api/auth/me");

      expect(afterLogout.status).toBe(401);

    } finally {
      try {
        if (verifiedTestDatabase) {
          await pool.query(
            "DELETE FROM public.users WHERE email = $1",
            [email]
          );
        }
      } finally {
        await pool.end();
      }
    }
  }, 30000);
});
