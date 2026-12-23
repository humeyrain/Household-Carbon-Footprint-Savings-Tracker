// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { AuthContext } from "../auth/AuthContext";
import { AuthenticatedLayout } from "../components/AuthenticatedLayout";

afterEach(cleanup);

function renderLayout(logout: () => Promise<void>) {
  return render(
    <AuthContext.Provider
      value={{
        user: {
          id: "test-user",
          email: "layout@example.invalid",
        },
        status: "authenticated",
        error: null,
        login: async () => {},
        refreshSession: async () => {},
        logout,
      }}
    >
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route element={<AuthenticatedLayout />}>
            <Route
              path="/dashboard"
              element={<h2>Test Dashboard</h2>}
            />
          </Route>

          <Route
            path="/login"
            element={<h2>Test Login</h2>}
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("Authenticated layout", () => {
  it("displays user information and navigation", () => {
    renderLayout(vi.fn(async () => {}));

    expect(
      screen.getByText("layout@example.invalid")
    ).toBeTruthy();

    expect(
      screen.getByRole("navigation", {
        name: "Uygulama menüsü",
      })
    ).toBeTruthy();

    expect(
      screen.getByRole("link", { name: "Hanem" })
        .getAttribute("href")
    ).toBe("/household");
  });

  it("logs out and redirects to login", async () => {
    const logout = vi.fn(async () => {});

    renderLayout(logout);

    fireEvent.click(
      screen.getByRole("button", { name: "Çıkış Yap" })
    );

    expect(logout).toHaveBeenCalledTimes(1);

    expect(
      await screen.findByText("Test Login")
    ).toBeTruthy();
  });

  it("disables logout while the request is pending", async () => {
    let complete!: () => void;

    const pending = new Promise<void>((resolve) => {
      complete = resolve;
    });

    const logout = vi.fn(() => pending);

    renderLayout(logout);

    fireEvent.click(
      screen.getByRole("button", { name: "Çıkış Yap" })
    );

    const button = screen.getByRole("button", {
      name: "Çıkış yapılıyor...",
    }) as HTMLButtonElement;

    expect(button.disabled).toBe(true);

    await act(async () => {
      complete();
    });

    expect(
      await screen.findByText("Test Login")
    ).toBeTruthy();
  });

  it("displays an error when logout fails", async () => {
    const logout = vi.fn(async () => {
      throw new Error("Network failure");
    });

    renderLayout(logout);

    fireEvent.click(
      screen.getByRole("button", { name: "Çıkış Yap" })
    );

    expect(await screen.findByRole("alert")).toBeTruthy();

    expect(
      screen.getByText("Test Dashboard")
    ).toBeTruthy();

    await waitFor(() => {
      const button = screen.getByRole("button", {
        name: "Çıkış Yap",
      }) as HTMLButtonElement;

      expect(button.disabled).toBe(false);
    });
  });
});

