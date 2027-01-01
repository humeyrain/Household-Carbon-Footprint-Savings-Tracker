// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ConsumptionPage } from "../pages/ConsumptionPage";
import { getMonthlyProfile } from "../services/householdApi";
import {
  createConsumption,
  deleteConsumption,
  getConsumption,
  updateConsumption,
} from "../services/consumptionApi";
import type { ConsumptionRecord } from "../services/consumptionApi";
import { currentErzurumMonth } from "../utils/period";

vi.mock("../services/householdApi", () => ({ getMonthlyProfile: vi.fn() }));
vi.mock("../services/consumptionApi", () => ({
  resourceTypes: ["ELECTRICITY", "NATURAL_GAS", "WATER"],
  createConsumption: vi.fn(),
  deleteConsumption: vi.fn(),
  getConsumption: vi.fn(),
  updateConsumption: vi.fn(),
}));

const month = currentErzurumMonth();
const monthly = {
  id: "1",
  month,
  members: 3,
  hasGas: false,
  heatingType: "CENTRAL" as const,
  gasIncludesHeating: false,
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ConsumptionPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(cleanup);

describe("Consumption page", () => {
  it("requires a saved monthly profile before entering consumption", async () => {
    vi.mocked(getMonthlyProfile).mockResolvedValue(null);
    vi.mocked(getConsumption).mockResolvedValue({
      month,
      periodStatus: "OPEN",
      records: [],
      completeness: { status: "MISSING_CONTEXT", missingResources: null },
    });
    renderPage();
    expect(await screen.findByText("Önce aylık hane profilini oluşturun")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Kaydet" })).toBeNull();
  });

  it("does not present non-applicable gas as a zero consumption record", async () => {
    vi.mocked(getMonthlyProfile).mockResolvedValue(monthly);
    vi.mocked(getConsumption).mockResolvedValue({
      month,
      periodStatus: "OPEN",
      records: [],
      completeness: { status: "INCOMPLETE", missingResources: ["ELECTRICITY", "WATER"] },
    });
    renderPage();
    expect(await screen.findByText("Uygulanamaz")).toBeTruthy();
    expect(screen.queryByRole("form", { name: "Doğal gaz tüketimi" })).toBeNull();
  });

  it("creates explicit zero, updates the record and confirms deletion", async () => {
    let records: ConsumptionRecord[] = [];
    vi.mocked(getMonthlyProfile).mockResolvedValue(monthly);
    vi.mocked(getConsumption).mockImplementation(async () => ({
      month,
      periodStatus: "OPEN",
      records: [...records],
      completeness: {
        status: "INCOMPLETE",
        missingResources: records.length ? ["ELECTRICITY"] : ["ELECTRICITY", "WATER"],
      },
    }));
    vi.mocked(createConsumption).mockImplementation(async (period, resourceType, quantity) => {
      const record: ConsumptionRecord = {
        id: "1",
        month: period,
        resourceType,
        quantity,
        unit: "m³",
        emissionFactorId: "5",
        estimatedEmissions: "0.00",
      };
      records = [record];
      return record;
    });
    vi.mocked(updateConsumption).mockImplementation(async (_id, quantity) => {
      records = [{ ...records[0], quantity }];
      return records[0];
    });
    vi.mocked(deleteConsumption).mockImplementation(async () => {
      records = [];
    });

    renderPage();
    const waterForm = () => within(screen.getByRole("form", { name: "Su tüketimi" }));
    await screen.findByRole("form", { name: "Su tüketimi" });
    fireEvent.change(waterForm().getByRole("textbox"), { target: { value: "0" } });
    fireEvent.click(waterForm().getByRole("button", { name: "Kaydet" }));
    await waitFor(() => expect(createConsumption).toHaveBeenCalledWith(month, "WATER", "0"));
    await waitFor(() => expect(waterForm().getByRole("button", { name: "Güncelle" })).toBeTruthy());

    fireEvent.change(waterForm().getByRole("textbox"), { target: { value: "2,5" } });
    fireEvent.click(waterForm().getByRole("button", { name: "Güncelle" }));
    await waitFor(() => expect(updateConsumption).toHaveBeenCalledWith("1", "2.5"));
    await waitFor(() =>
      expect((waterForm().getByRole("textbox") as HTMLInputElement).value).toBe("2,5"),
    );

    fireEvent.click(waterForm().getByRole("button", { name: "Sil" }));
    fireEvent.click(waterForm().getByRole("button", { name: "Silmeyi onayla" }));
    await waitFor(() => expect(deleteConsumption).toHaveBeenCalledWith("1"));
    await waitFor(() => expect(waterForm().getByRole("button", { name: "Kaydet" })).toBeTruthy());
  });
});
