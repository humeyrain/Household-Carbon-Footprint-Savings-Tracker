// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ConsumptionHistory } from "../components/ConsumptionHistory";
import { ReportsPage } from "../pages/ReportsPage";
import { getHistoryReport, getMonthlyReport } from "../services/reportApi";
import type { HistoricalItem, MonthlyReport, ReportResource } from "../services/reportApi";

vi.mock("../services/reportApi", () => ({
  getHistoryReport: vi.fn(),
  getMonthlyReport: vi.fn(),
  getComparisonReport: vi.fn(),
}));
const resource = (
  resourceType: ReportResource["resourceType"],
  status: ReportResource["status"],
  quantity: string | null,
): ReportResource => ({
  resourceType,
  status,
  quantity,
  unit: resourceType === "ELECTRICITY" ? "kWh" : resourceType === "NATURAL_GAS" ? "Sm3" : "m3",
  estimatedEmissions: null,
  emissionFactor: null,
});
const base: HistoricalItem = {
  month: "2026-10",
  periodStatus: "CLOSED",
  emissionUnit: "kg CO2e",
  members: 3,
  hasGas: true,
  completeness: "COMPLETE",
  missingResources: [],
  resources: [
    resource("ELECTRICITY", "RECORDED", "100.123"),
    resource("NATURAL_GAS", "RECORDED", "25.000"),
    resource("WATER", "RECORDED", "12.000"),
  ],
  availableSubtotalEstimatedEmissions: "90.00",
  totalEstimatedEmissions: "90.00",
  perPersonEstimatedEmissions: "30.00",
  weatherAvailability: "UNAVAILABLE",
};
const items: HistoricalItem[] = [
  {
    ...base,
    month: "2026-09",
    members: null,
    hasGas: null,
    completeness: "MISSING_CONTEXT",
    missingResources: null,
    resources: [],
    totalEstimatedEmissions: null,
    perPersonEstimatedEmissions: null,
  },
  base,
  {
    ...base,
    month: "2026-11",
    hasGas: false,
    completeness: "INCOMPLETE",
    missingResources: ["WATER"],
    resources: [
      resource("ELECTRICITY", "RECORDED", "0.000"),
      resource("NATURAL_GAS", "NOT_APPLICABLE", null),
      resource("WATER", "MISSING", null),
    ],
    totalEstimatedEmissions: null,
    perPersonEstimatedEmissions: null,
  },
  {
    ...base,
    month: "2026-12",
    periodStatus: "OPEN",
    resources: [
      resource("ELECTRICITY", "RECORDED", "20.000"),
      resource("WATER", "RECORDED", "2.000"),
      resource("NATURAL_GAS", "RECORDED", "5.000"),
    ],
  },
];
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

describe("Historical consumption", () => {
  it("shows actual partial-month readings, zero, missing context and inapplicable resources separately", () => {
    render(<ConsumptionHistory items={items} />);
    const table = screen.getByRole("table", {
      name: "Geçmiş ayların tüketim verileri (hane toplamı)",
    });
    const partial = within(table).getByRole("row", { name: /Kas 2026/ });
    expect(within(partial).getByText("0")).toBeTruthy();
    expect(within(partial).getByText("Uygulanamaz")).toBeTruthy();
    expect(within(partial).getByText("Kayıt yok")).toBeTruthy();
    expect(within(table).getAllByText("Hane profili yok")).toHaveLength(3);
    expect(within(table).getByText("100,123")).toBeTruthy();
    expect(
      within(table).getByRole("rowheader", { name: /Ara 2026.*Ay devam ediyor/ }),
    ).toBeTruthy();
  });
  it("shows all three charts using separate units and never substitutes missing gas with zero", () => {
    render(<ConsumptionHistory items={items} />);
    const select = screen.getByLabelText("Grafik kaynağı");
    let chart = screen.getByLabelText("Elektrik tüketim grafiği");
    expect(within(chart).getByText("100,123")).toBeTruthy();
    expect(within(chart).getByText("0")).toBeTruthy();
    expect(chart.querySelectorAll(".carbon-bar-fill")).toHaveLength(3);
    expect(chart.querySelectorAll(".carbon-bar-missing")).toHaveLength(1);
    fireEvent.change(select, { target: { value: "NATURAL_GAS" } });
    chart = screen.getByLabelText("Doğal gaz tüketim grafiği");
    expect(screen.getByText("Doğal gaz tüketimi (Sm³ / hane)")).toBeTruthy();
    expect(within(chart).getByText("Uygulanamaz")).toBeTruthy();
    expect(within(chart).queryByText("0")).toBeNull();
    expect(chart.querySelectorAll(".carbon-bar-missing")).toHaveLength(2);
    fireEvent.change(select, { target: { value: "WATER" } });
    chart = screen.getByLabelText("Su tüketim grafiği");
    expect(screen.getByText("Su tüketimi (m³ / hane)")).toBeTruthy();
    expect(within(chart).getByText("12")).toBeTruthy();
    expect(within(chart).getByText("Kayıt yok")).toBeTruthy();
  });
  it("renders missing periods as gaps and excludes future observations", () => {
    render(
      <ConsumptionHistory
        items={[items[0], { ...base, month: "2099-01", periodStatus: "FUTURE" }]}
      />,
    );
    expect(screen.getByText("Bu kaynak için kayıtlı tüketim bulunmuyor.")).toBeTruthy();
    const chart = screen.getByLabelText("Elektrik tüketim grafiği");
    expect(chart.querySelectorAll(".carbon-bar-fill")).toHaveLength(0);
    expect(chart.querySelectorAll(".carbon-bar-missing")).toHaveLength(2);
    expect(within(chart).getByText("Henüz başlamadı")).toBeTruthy();
  });
  it("loads six and twelve months in the same reports page and displays the corresponding consumption rows", async () => {
    const monthly: MonthlyReport = {
      ...base,
      completeness: { status: "COMPLETE", missingResources: [] },
    };
    vi.mocked(getMonthlyReport).mockResolvedValue(monthly);
    vi.mocked(getHistoryReport).mockImplementation(async (endMonth, months) => ({
      endMonth,
      months,
      items: Array.from({ length: months }, (_, i) => ({
        ...base,
        month: "2026-" + String(i + 1).padStart(2, "0"),
      })),
    }));
    render(
      <MemoryRouter initialEntries={["/reports?month=2026-12"]}>
        <ReportsPage />
      </MemoryRouter>,
    );
    const tableName = "Geçmiş ayların tüketim verileri (hane toplamı)";
    const table = await screen.findByRole("table", { name: tableName });
    expect(within(table).getAllByRole("row")).toHaveLength(7);
    expect(getHistoryReport).toHaveBeenCalledWith("2026-12", 6);
    fireEvent.change(screen.getByLabelText("Geçmiş dönem"), { target: { value: "12" } });
    await waitFor(() =>
      expect(
        within(screen.getByRole("table", { name: tableName })).getAllByRole("row"),
      ).toHaveLength(13),
    );
    expect(getHistoryReport).toHaveBeenLastCalledWith("2026-12", 12);
  });
});
