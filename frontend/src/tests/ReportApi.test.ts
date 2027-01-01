import { afterEach, describe, expect, it, vi } from "vitest";
import { getComparisonReport, getHistoryReport, getMonthlyReport } from "../services/reportApi";
import { chartValues, displayUnit, formatDecimal, percentage } from "../utils/reportFormat";
import type { HistoricalItem } from "../services/reportApi";

afterEach(() => {
  vi.unstubAllGlobals();
});

function response(data: unknown) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify({ success: true, data }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
describe("Report APIs", () => {
  it("loads the selected monthly report without inventing totals", async () => {
    const data = { month: "2026-01", totalEstimatedEmissions: null };
    const fetchMock = response(data);
    expect(await getMonthlyReport("2026-01")).toEqual(data);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/reports/monthly?month=2026-01");
  });
  it.each([6, 12] as const)("requests the %s-month history range", async (months) => {
    const data = { endMonth: "2026-01", months, items: [] };
    const fetchMock = response(data);
    expect(await getHistoryReport("2026-01", months)).toEqual(data);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/reports/history?endMonth=2026-01&months=" + months,
    );
  });
  it("requests the backend natural gas comparison", async () => {
    const fetchMock = response({ status: "NO_HISTORY" });
    await getComparisonReport("2026-01", "NATURAL_GAS");
    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/reports/comparison?month=2026-01&resourceType=NATURAL_GAS",
    );
  });
});

describe("Report presentation", () => {
  it("preserves null and explicit zero", () => {
    expect(formatDecimal(null)).toBe("—");
    expect(formatDecimal("0.00")).toBe("0,00");
    expect(percentage(null)).toBe("—");
  });
  it("formats decimal strings without floating point rounding", () => {
    expect(formatDecimal("999999999999999.995")).toBe("1.000.000.000.000.000,00");
    expect(formatDecimal("-1.245")).toBe("−1,25");
    expect(formatDecimal("13.005", 3)).toBe("13,005");
  });
  it("preserves standard cubic metres", () => {
    expect(displayUnit("Sm3")).toBe("Sm³");
    expect(displayUnit("m3")).toBe("m³");
  });
  it("keeps missing and incomplete historical periods out of the chart", () => {
    const base: HistoricalItem = {
      month: "2026-01",
      periodStatus: "CLOSED",
      emissionUnit: "kg CO2e",
      members: 3,
      hasGas: true,
      resources: [],
      availableSubtotalEstimatedEmissions: "25",
      totalEstimatedEmissions: "25",
      perPersonEstimatedEmissions: "8.33",
      weatherAvailability: "UNAVAILABLE",
      completeness: "COMPLETE",
      missingResources: [],
    };
    expect(
      chartValues([
        base,
        { ...base, completeness: "INCOMPLETE" },
        { ...base, totalEstimatedEmissions: "0" },
        { ...base, totalEstimatedEmissions: null },
        { ...base, periodStatus: "FUTURE" },
      ]),
    ).toEqual([25, null, 0, null, null]);
  });
});
