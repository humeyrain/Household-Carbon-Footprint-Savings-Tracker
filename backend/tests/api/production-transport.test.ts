import { afterAll, beforeAll, expect, it, vi } from "vitest";
import request from "supertest";
import type { Express } from "express";

let app: Express;
beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("APP_ORIGIN", "https://carbon.example.invalid");
  vi.stubEnv("SESSION_SECRET", "test-only-transport-secret-for-middleware");
  app = (await import("../../src/app")).default;
});
afterAll(() => {
  vi.unstubAllEnvs();
});
it("rejects plain HTTP in production", async () => {
  const r = await request(app).get("/api/auth/me");
  expect(r.status).toBe(403);
  expect(r.body.error.code).toBe("HTTPS_REQUIRED");
});
it("requires authentication even behind the local TLS proxy", async () => {
  const r = await request(app).get("/api/auth/me").set("X-Forwarded-Proto", "https");
  expect(r.status).toBe(401);
});
