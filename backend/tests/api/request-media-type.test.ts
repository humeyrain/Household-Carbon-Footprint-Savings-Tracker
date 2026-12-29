import express from "express";
import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../../src/app";
import { requestSecurity } from "../../src/middleware/requestSecurity";

const header = { "X-Carbon-Request": "1" };

// This small isolated harness tests the middleware without a database or
// session secret; one regression test also exercises the real API.
const harness = express();
harness.use(express.json());
harness.use(requestSecurity);
harness.use((_req, res) => {
  res.status(204).end();
});

describe("JSON request media type", () => {
  it("rejects text/plain on the actual login endpoint with HTTP 415", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set(header)
      .set("Content-Type", "text/plain")
      .send("invalid");
    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe("UNSUPPORTED_MEDIA_TYPE");
  });

  it.each(["text/plain", "application/x-www-form-urlencoded", "application/xml"])(
    "rejects unsupported content type %s",
    async (type) => {
      const response = await request(harness)
        .put("/payload")
        .set(header)
        .set("Content-Type", type)
        .send("value=1");
      expect(response.status).toBe(415);
    },
  );

  it("rejects a non-empty body with no Content-Type", async () => {
    const response = await request(harness)
      .post("/payload")
      .set(header)
      .send("invalid")
      .unset("Content-Type");
    expect(response.status).toBe(415);
  });

  it("accepts JSON with charset parameter", async () => {
    const response = await request(harness)
      .post("/payload")
      .set(header)
      .set("Content-Type", "application/json; charset=utf-8")
      .send({ value: 1 });
    expect(response.status).toBe(204);
  });

  it("allows bodyless logout", async () => {
    expect((await request(harness).post("/logout").set(header)).status).toBe(204);
  });

  it("allows bodyless resource deletion", async () => {
    expect((await request(harness).delete("/consumption/1").set(header)).status).toBe(204);
  });

  it("allows JSON account deletion", async () => {
    expect(
      (
        await request(harness)
          .delete("/account")
          .set(header)
          .send({ password: "test", confirmDeletion: true })
      ).status,
    ).toBe(204);
  });

  it("does not bypass the security header requirement for unsupported media", async () => {
    expect(
      (await request(harness).post("/payload").set("Content-Type", "text/plain").send("invalid"))
        .status,
    ).toBe(403);
  });
});
