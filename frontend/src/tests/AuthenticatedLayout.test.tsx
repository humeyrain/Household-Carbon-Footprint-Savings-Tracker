// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { ApiError } from "../services/apiClient";
import { AuthContext } from "../auth/AuthContext";
import { AuthenticatedLayout } from "../components/AuthenticatedLayout";

afterEach(cleanup);

function renderLayout(
  logout: () => Promise<void>,
  deleteAccount = vi.fn(async (_password: string) => {
    void _password;
  }),
) {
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
        deleteAccount,
      }}
    >
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route element={<AuthenticatedLayout />}>
            <Route path="/dashboard" element={<h2>Test Dashboard</h2>} />
          </Route>

          <Route path="/login" element={<h2>Test Login</h2>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("Authenticated layout", () => {
  it("displays user information and navigation", () => {
    renderLayout(vi.fn(async () => {}));

    expect(screen.getByText("layout@example.invalid")).toBeTruthy();

    expect(
      screen.getByRole("navigation", {
        name: "Uygulama menüsü",
      }),
    ).toBeTruthy();

    expect(screen.getByRole("link", { name: "Hanem" }).getAttribute("href")).toBe("/household");
  });

  it("logs out and redirects to login", async () => {
    const logout = vi.fn(async () => {});

    renderLayout(logout);

    fireEvent.click(screen.getByRole("button", { name: "Çıkış Yap" }));

    expect(logout).toHaveBeenCalledTimes(1);

    expect(await screen.findByText("Test Login")).toBeTruthy();
  });

  it("disables logout while the request is pending", async () => {
    let complete!: () => void;

    const pending = new Promise<void>((resolve) => {
      complete = resolve;
    });

    const logout = vi.fn(() => pending);

    renderLayout(logout);

    fireEvent.click(screen.getByRole("button", { name: "Çıkış Yap" }));

    const button = screen.getByRole("button", {
      name: "Çıkış yapılıyor...",
    }) as HTMLButtonElement;

    expect(button.disabled).toBe(true);

    await act(async () => {
      complete();
    });

    expect(await screen.findByText("Test Login")).toBeTruthy();
  });

  it("displays an error when logout fails", async () => {
    const logout = vi.fn(async () => {
      throw new Error("Network failure");
    });

    renderLayout(logout);

    fireEvent.click(screen.getByRole("button", { name: "Çıkış Yap" }));

    expect(await screen.findByRole("alert")).toBeTruthy();

    expect(screen.getByText("Test Dashboard")).toBeTruthy();

    await waitFor(() => {
      const button = screen.getByRole("button", {
        name: "Çıkış Yap",
      }) as HTMLButtonElement;

      expect(button.disabled).toBe(false);
    });
  });
});

describe("Account deletion form", () => {
  function open() {
    fireEvent.click(screen.getByRole("button", { name: "Hesabımı sil" }));
    return screen.getByRole("button", { name: "Hesabı kalıcı olarak sil" }) as HTMLButtonElement;
  }
  function fill() {
    fireEvent.change(screen.getByLabelText("Mevcut parola"), {
      target: { value: "ExamplePassword" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
  }
  it("requires password and explicit confirmation and cancels safely", () => {
    const remove = vi.fn(async (_password: string) => {
      void _password;
    });
    renderLayout(
      vi.fn(async () => {}),
      remove,
    );
    const submit = open();
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Mevcut parola"), {
      target: { value: "ExamplePassword" },
    });
    expect(submit.disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Vazgeç" }));
    expect(remove).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("Mevcut parola")).toBeNull();
    expect(open().disabled).toBe(true);
  });
  it("submits confirmed deletion and redirects", async () => {
    const remove = vi.fn(async (_password: string) => {
      void _password;
    });
    renderLayout(
      vi.fn(async () => {}),
      remove,
    );
    const submit = open();
    fill();
    fireEvent.click(submit);
    expect(remove).toHaveBeenCalledWith("ExamplePassword");
    expect(await screen.findByText("Test Login")).toBeTruthy();
  });
  it("keeps the account screen and clears sensitive input after rejection", async () => {
    const remove = vi.fn(async (_password: string) => {
      void _password;
      throw new ApiError("Invalid", 401, "INVALID_CREDENTIALS");
    });
    renderLayout(
      vi.fn(async () => {}),
      remove,
    );
    const submit = open();
    fill();
    fireEvent.click(submit);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect((screen.getByLabelText("Mevcut parola") as HTMLInputElement).value).toBe("");
    expect(submit.disabled).toBe(true);
    expect(screen.getByText("Test Dashboard")).toBeTruthy();
  });
});
