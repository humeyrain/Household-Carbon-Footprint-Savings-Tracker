import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "vitest";

import { apiRequest } from "../services/apiClient";

function mockResponse(body: unknown, status = 200) {
  const mock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: {
        "Content-Type": "application/json",
      },
    })
  );

  vi.stubGlobal("fetch", mock);

  return mock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Shared API client", () => {
  it("returns data from a successful GET request", async () => {
    const mock = mockResponse({
      success: true,
      data: { status: "OK" },
    });

    const result = await apiRequest<{ status: string }>(
      "/api/health"
    );

    expect(result).toEqual({ status: "OK" });
    expect(mock).toHaveBeenCalledWith(
      "/api/health",
      expect.objectContaining({ method: "GET" })
    );

    const headers = new Headers(mock.mock.calls[0][1].headers);
    expect(headers.has("X-Carbon-Request")).toBe(false);
  });

  it("adds the required security header to POST requests", async () => {
    const mock = mockResponse({
      success: true,
      data: {},
    });

    await apiRequest("/api/auth/logout", {
      method: "POST",
    });

    const headers = new Headers(mock.mock.calls[0][1].headers);

    expect(headers.get("X-Carbon-Request")).toBe("1");
  });

  it("adds the JSON content type when a body exists", async () => {
    const mock = mockResponse({
      success: true,
      data: {},
    });

    await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "test@example.com" }),
    });

    const headers = new Headers(mock.mock.calls[0][1].headers);

    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("uses same-origin session credentials", async () => {
    const mock = mockResponse({
      success: true,
      data: {},
    });

    await apiRequest("/api/auth/me");

    expect(mock).toHaveBeenCalledWith(
      "/api/auth/me",
      expect.objectContaining({
        credentials: "same-origin",
        cache: "no-store",
      })
    );
  });

  it("handles unauthorized responses", async () => {
    mockResponse({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Login required",
      },
    }, 401);

    await expect(
      apiRequest("/api/auth/me")
    ).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });
  });

  it("handles forbidden requests", async () => {
    mockResponse({
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: "Forbidden",
      },
    }, 403);

    await expect(
      apiRequest("/api/auth/logout", { method: "POST" })
    ).rejects.toMatchObject({
      status: 403,
      code: "INVALID_REQUEST",
    });
  });

  it("handles network failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network failure"))
    );

    await expect(
      apiRequest("/api/health")
    ).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });

  it("handles invalid JSON responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("Invalid JSON", { status: 200 })
      )
    );

    await expect(
      apiRequest("/api/health")
    ).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });

  it("rejects successful responses without data", async () => {
    mockResponse({ success: true });

    await expect(
      apiRequest("/api/health")
    ).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });

  it("rejects unsuccessful API responses", async () => {
    mockResponse({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid input",
      },
    }, 400);

    await expect(
      apiRequest("/api/auth/register", { method: "POST" })
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid input",
    });
  });
});
