// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MonthlyReportPanel } from "../components/MonthlyReportPanel";
import { HistoryChart, HistoryPanel } from "../components/HistoryPanel";
import { ComparisonPage } from "../pages/ComparisonPage";
import { getComparisonReport, getHistoryReport, getMonthlyReport } from "../services/reportApi";
import type { HistoricalItem, MonthlyReport } from "../services/reportApi";

vi.mock("../services/reportApi", () => ({
  getMonthlyReport: vi.fn(),
  getHistoryReport: vi.fn(),
  getComparisonReport: vi.fn(),
}));
const monthly: MonthlyReport = {
  month: "2026-01",
  periodStatus: "CLOSED",
  emissionUnit: "kg CO2e",
  members: 3,
  hasGas: false,
  resources: [],
  availableSubtotalEstimatedEmissions: "90",
  totalEstimatedEmissions: "90.00",
  perPersonEstimatedEmissions: "30.00",
  weatherAvailability: "UNAVAILABLE",
  completeness: { status: "COMPLETE", missingResources: [] },
};
const historical: HistoricalItem = { ...monthly, completeness: "COMPLETE", missingResources: [] };
beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(cleanup);
function showMonthly(data: MonthlyReport) {
  vi.mocked(getMonthlyReport).mockResolvedValue(data);
  render(
    <MemoryRouter>
      <MonthlyReportPanel month="2026-01" />
    </MemoryRouter>,
  );
}
describe("Report screens", () => {
  it("shows server-provided total and per-person values", async () => {
    showMonthly(monthly);
    expect(await screen.findByText("90,00")).toBeTruthy();
    expect(screen.getByText("30,00")).toBeTruthy();
  });
  it("does not replace incomplete totals with a zero subtotal", async () => {
    showMonthly({
      ...monthly,
      availableSubtotalEstimatedEmissions: "0.00",
      totalEstimatedEmissions: null,
      perPersonEstimatedEmissions: null,
      completeness: { status: "INCOMPLETE", missingResources: ["WATER"] },
    });
    expect(await screen.findByText("0,00 kg CO₂e")).toBeTruthy();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });
  it("requires a household context when none exists", async () => {
    showMonthly({
      ...monthly,
      members: null,
      hasGas: null,
      totalEstimatedEmissions: null,
      perPersonEstimatedEmissions: null,
      availableSubtotalEstimatedEmissions: null,
      completeness: { status: "MISSING_CONTEXT", missingResources: null },
    });
    expect(await screen.findByRole("link", { name: "Hane profilini tamamla" })).toBeTruthy();
  });
  it("keeps historical missing periods distinguishable from recorded zero", () => {
    render(
      <HistoryChart
        items={[
          { ...historical, totalEstimatedEmissions: "0.00", perPersonEstimatedEmissions: "0.00" },
          {
            ...historical,
            month: "2026-02",
            completeness: "MISSING_CONTEXT",
            totalEstimatedEmissions: null,
            perPersonEstimatedEmissions: null,
          },
        ]}
      />,
    );
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByText("Hane profili yok")).toBeTruthy();
    expect(screen.getAllByText("0,00").length).toBeGreaterThan(0);
  });
  it("requests twelve months when the history panel is configured for twelve", async () => {
    vi.mocked(getHistoryReport).mockResolvedValue({ endMonth: "2026-01", months: 12, items: [] });
    render(<HistoryPanel month="2026-01" months={12} />);
    expect(
      await screen.findByText("Henüz çizilebilecek tam aylık emisyon kaydı bulunmuyor."),
    ).toBeTruthy();
    expect(getHistoryReport).toHaveBeenCalledWith("2026-01", 12);
  });
  it("shows the open-period restriction from the comparison API", async () => {
    vi.mocked(getComparisonReport).mockResolvedValue({
      month: "2026-01",
      resourceType: "ELECTRICITY",
      unit: "kWh",
      currentQuantity: "0",
      status: "OPEN_PERIOD",
      primaryComparison: null,
      additionalComparisons: [],
      limitations: ["FULL_MONTH_COMPARISON_REQUIRES_CLOSED_MONTH"],
    });
    render(
      <MemoryRouter>
        <ComparisonPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Ay henüz kapanmadı")).toBeTruthy();
    expect(screen.getByText("Karşılaştırma için ay kapanmalıdır.")).toBeTruthy();
  });
});

it("shows a single provisional message for an open dashboard month", async () => {
  vi.mocked(getMonthlyReport).mockResolvedValue({ ...monthly, periodStatus: "OPEN" });
  render(
    <MemoryRouter>
      <MonthlyReportPanel month={monthly.month} showFactors={false} />
    </MemoryRouter>,
  );
  expect(await screen.findByText("Hanenin bu ayki tahmini karbon ayak izi")).toBeTruthy();
  expect(screen.getByText("Ay sonuna kadar sonuçlar değişebilir.")).toBeTruthy();
  expect(screen.queryByText(/Tam kayıt|Meteorolojik veri|karşılaştırma ay kapanınca/)).toBeNull();
});
it("labels ongoing months and explains gaps only when present", () => {
  const { rerender } = render(<HistoryChart items={[{ ...historical, periodStatus: "OPEN" }]} />);
  expect(screen.getByText("Ay devam ediyor")).toBeTruthy();
  expect(screen.queryByText(/Kesikli çizgi/)).toBeNull();
  rerender(
    <HistoryChart
      items={[
        historical,
        {
          ...historical,
          month: "2025-12",
          completeness: "INCOMPLETE",
          totalEstimatedEmissions: null,
        },
      ]}
    />,
  );
  expect(screen.getByText(/Kesikli çizgi/)).toBeTruthy();
});
