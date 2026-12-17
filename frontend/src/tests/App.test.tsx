// @vitest-environment jsdom

import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "vitest";

import {
  render,
  screen,
  cleanup,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

import App from "../App";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("System connection screen", () => {
  it("renders the application heading", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: "Sistem Bağlantı Kontrolü",
      })
    ).toBeInTheDocument();
  });

  it("displays successful connection results", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { status: "OK" },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { status: "READY" },
          }),
        })
    );

    render(<App />);

    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", {
        name: "Bağlantıları Kontrol Et",
      })
    );

    expect(
      await screen.findByText(
        "Üç katman arasındaki temel bağlantılar başarıyla doğrulandı."
      )
    ).toBeInTheDocument();
  });
});