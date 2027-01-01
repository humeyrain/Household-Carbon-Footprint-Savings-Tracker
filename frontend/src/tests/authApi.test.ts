import { describe, it, expect, vi, beforeEach } from "vitest";

import { apiRequest } from "../services/apiClient";

import {
  registerUser,
  loginUser,
  getCurrentUser,
  logoutUser,
  deleteAccount,
} from "../services/authApi";

vi.mock("../services/apiClient", () => ({
  apiRequest: vi.fn(),
}));

const requestMock = vi.mocked(apiRequest);

const credentials = {
  email: "test@example.com",
  password: "TestPassword123",
};

const user = {
  id: "test-user-id",
  email: credentials.email,
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("Authentication API", () => {
  it("sends registration requests correctly", async () => {
    requestMock.mockResolvedValue(user);

    expect(await registerUser(credentials)).toEqual(user);

    expect(requestMock).toHaveBeenCalledWith("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  });

  it("sends login requests correctly", async () => {
    requestMock.mockResolvedValue(user);

    expect(await loginUser(credentials)).toEqual(user);

    expect(requestMock).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  });

  it("retrieves the current authenticated user", async () => {
    requestMock.mockResolvedValue(user);

    expect(await getCurrentUser()).toEqual(user);

    expect(requestMock).toHaveBeenCalledWith("/api/auth/me");
  });

  it("sends logout requests correctly", async () => {
    const result = { message: "Logged out" };

    requestMock.mockResolvedValue(result);

    expect(await logoutUser()).toEqual(result);

    expect(requestMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
  });

  it("propagates authentication errors", async () => {
    requestMock.mockRejectedValue(new Error("Invalid credentials"));

    await expect(loginUser(credentials)).rejects.toThrow("Invalid credentials");
  });
});

it("sends account deletion confirmation and password", async () => {
  requestMock.mockResolvedValue(undefined);
  await expect(deleteAccount("ExamplePassword")).resolves.toBeUndefined();
  expect(requestMock).toHaveBeenCalledWith("/api/auth/account", {
    method: "DELETE",
    body: JSON.stringify({ password: "ExamplePassword", confirmDeletion: true }),
  });
});
