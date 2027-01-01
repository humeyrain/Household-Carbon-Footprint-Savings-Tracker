// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { HouseholdForm } from "../components/HouseholdForm";

afterEach(cleanup);

const initial = {
  members: 3,
  hasGas: true,
  heatingType: "NATURAL_GAS" as const,
  gasIncludesHeating: true,
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
};

describe("Household form", () => {
  it("submits an explicitly confirmed profile", async () => {
    const save = vi.fn(async () => {});
    render(
      <HouseholdForm initial={initial} onSave={save} label="Test profile" savedMessage="Saved" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Kaydet" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(initial));
    expect(await screen.findByText("Saved")).toBeTruthy();
  });

  it("does not submit invalid natural gas heating configuration", async () => {
    const save = vi.fn(async () => {});
    render(
      <HouseholdForm initial={initial} onSave={save} label="Test profile" savedMessage="Saved" />,
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Doğal gaz bağlantısı var" }));
    fireEvent.click(screen.getByRole("button", { name: "Kaydet" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(save).not.toHaveBeenCalled();
  });

  it("shows a failed save rather than a success message", async () => {
    const save = vi.fn(async () => {
      throw new Error("Save failed");
    });
    render(
      <HouseholdForm initial={initial} onSave={save} label="Test profile" savedMessage="Saved" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Kaydet" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByText("Saved")).toBeNull();
  });
});
