import {
  describe,
  it,
  expect,
} from "vitest";

import request from "supertest";

import app from "../../src/app";

describe("API security", () => {

  it("rejects mutation requests without security header", async () => {

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email: "test@example.invalid",
        password: "TestPassword123",
      });

    expect(response.status).toBe(403);

    expect(response.body.error.code)
      .toBe("INVALID_REQUEST");
  });

  it("rejects a foreign request origin", async () => {

    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", "https://example.invalid")
      .set("X-Carbon-Request", "1")
      .send({
        email: "test@example.invalid",
        password: "TestPassword123",
      });

    expect(response.status).toBe(403);

    expect(response.body.error.code)
      .toBe("FORBIDDEN_ORIGIN");
  });

  it("returns 404 for an unknown route", async () => {

    const response = await request(app)
      .get("/api/unknown");

    expect(response.status).toBe(404);
  });

  it("does not expose framework identification", async () => {

    const response = await request(app)
      .get("/api/health");

    expect(response.headers["x-powered-by"])
      .toBeUndefined();
  });
});