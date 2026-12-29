// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { renderHook, waitFor, act, cleanup } from "@testing-library/react";

import { AuthProvider } from "../auth/AuthProvider";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../services/apiClient";

import { getCurrentUser, loginUser, logoutUser, deleteAccount } from "../services/authApi";

import type { AuthUser } from "../services/authApi";

vi.mock("../services/authApi", () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  logoutUser: vi.fn(),
  deleteAccount: vi.fn(),
}));

const currentUserMock = vi.mocked(getCurrentUser);
const loginMock = vi.mocked(loginUser);
const logoutMock = vi.mocked(logoutUser);

const user = {
  id: "test-user-id",
  email: "test@example.com",
};

const credentials = {
  email: user.email,
  password: "TestPassword123",
};

function unauthorized() {
  return new ApiError("Login required", 401, "UNAUTHORIZED");
}

function deferred<T>() {
  let resolve!: (value: T) => void;

  const promise = new Promise<T>((done) => {
    resolve = done;
  });

  return { promise, resolve };
}

function setup() {
  return renderHook(() => useAuth(), {
    wrapper: AuthProvider,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  currentUserMock.mockRejectedValue(unauthorized());
});

afterEach(() => {
  cleanup();
});

describe("Authentication context", () => {
  it("starts with a loading status", () => {
    const pending = deferred<AuthUser>();

    currentUserMock.mockReturnValue(pending.promise);

    const { result } = setup();

    expect(result.current.status).toBe("loading");
    expect(result.current.user).toBeNull();
  });

  it("restores an existing session", async () => {
    currentUserMock.mockResolvedValue(user);

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("authenticated");
    });

    expect(result.current.user).toEqual(user);
    expect(result.current.error).toBeNull();
  });

  it("recognizes an unauthenticated user", async () => {
    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("anonymous");
    });

    expect(result.current.user).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("distinguishes network errors from missing sessions", async () => {
    currentUserMock.mockRejectedValue(new ApiError("Network failure", 0, "NETWORK_ERROR"));

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });

    expect(result.current.error).toBe("Network failure");
    expect(result.current.user).toBeNull();
  });

  it("authenticates a user after successful login", async () => {
    loginMock.mockResolvedValue(user);

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("anonymous");
    });

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(loginMock).toHaveBeenCalledWith(credentials);
    expect(result.current.status).toBe("authenticated");
    expect(result.current.user).toEqual(user);
  });

  it("handles invalid login credentials", async () => {
    loginMock.mockRejectedValue(new ApiError("Invalid credentials", 401, "INVALID_CREDENTIALS"));

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("anonymous");
    });

    await act(async () => {
      await expect(result.current.login(credentials)).rejects.toThrow("Invalid credentials");
    });

    expect(result.current.user).toBeNull();
    expect(result.current.status).toBe("anonymous");
    expect(result.current.error).toBe("Invalid credentials");
  });

  it("clears the session after logout", async () => {
    currentUserMock.mockResolvedValue(user);

    logoutMock.mockResolvedValue({
      message: "Logged out",
    });

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("authenticated");
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(result.current.user).toBeNull();
    expect(result.current.status).toBe("anonymous");
  });

  it("handles an expired session during logout", async () => {
    currentUserMock.mockResolvedValue(user);
    logoutMock.mockRejectedValue(unauthorized());

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("authenticated");
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.status).toBe("anonymous");
  });

  it("preserves session state when logout fails", async () => {
    currentUserMock.mockResolvedValue(user);

    logoutMock.mockRejectedValue(new ApiError("Network failure", 0, "NETWORK_ERROR"));

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("authenticated");
    });

    await act(async () => {
      await expect(result.current.logout()).rejects.toThrow("Network failure");
    });

    expect(result.current.user).toEqual(user);
    expect(result.current.status).toBe("authenticated");
    expect(result.current.error).toBe("Network failure");
  });

  it("allows retrying a failed session check", async () => {
    currentUserMock.mockRejectedValue(new ApiError("Network failure", 0, "NETWORK_ERROR"));

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });

    currentUserMock.mockResolvedValue(user);

    await act(async () => {
      await result.current.refreshSession();
    });

    expect(result.current.status).toBe("authenticated");
    expect(result.current.user).toEqual(user);
    expect(result.current.error).toBeNull();
  });

  it("ignores a stale session response after login", async () => {
    const pending = deferred<AuthUser>();

    currentUserMock.mockReturnValue(pending.promise);
    loginMock.mockResolvedValue(user);

    const { result } = setup();

    await act(async () => {
      await result.current.login(credentials);
    });

    await act(async () => {
      pending.resolve({
        id: "old-user",
        email: "old@example.com",
      });

      await pending.promise;
    });

    expect(result.current.status).toBe("authenticated");
    expect(result.current.user).toEqual(user);
  });

  it("ignores a stale session response after logout", async () => {
    currentUserMock.mockResolvedValue(user);

    logoutMock.mockResolvedValue({
      message: "Logged out",
    });

    const { result } = setup();

    await waitFor(() => {
      expect(result.current.status).toBe("authenticated");
    });

    const pending = deferred<AuthUser>();

    currentUserMock.mockReturnValue(pending.promise);

    let refresh!: Promise<void>;

    act(() => {
      refresh = result.current.refreshSession();
    });

    await act(async () => {
      await result.current.logout();
    });

    await act(async () => {
      pending.resolve(user);
      await refresh;
    });

    expect(result.current.status).toBe("anonymous");
    expect(result.current.user).toBeNull();
  });
});

describe("Account deletion context", () => {
  it("clears the authenticated state only after successful deletion", async () => {
    currentUserMock.mockResolvedValue(user);
    vi.mocked(deleteAccount).mockResolvedValue(undefined);
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    await act(async () => {
      await result.current.deleteAccount("ExamplePassword");
    });
    expect(deleteAccount).toHaveBeenCalledWith("ExamplePassword");
    expect(result.current.status).toBe("anonymous");
    expect(result.current.user).toBeNull();
  });
  it("preserves authentication if deletion is rejected", async () => {
    currentUserMock.mockResolvedValue(user);
    vi.mocked(deleteAccount).mockRejectedValue(new ApiError("Invalid", 401, "INVALID_CREDENTIALS"));
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    await act(async () => {
      await expect(result.current.deleteAccount("wrong")).rejects.toThrow("Invalid");
    });
    expect(result.current.status).toBe("authenticated");
    expect(result.current.user).toEqual(user);
  });
});
