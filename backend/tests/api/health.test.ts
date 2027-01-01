import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app";

describe("Health API", () => {
  it("returns HTTP 200 and OK status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      data: {
        status: "OK",
      },
    });
  });
});
