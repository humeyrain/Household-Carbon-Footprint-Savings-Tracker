// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { useMonthQuery } from "../hooks/useMonthQuery";
import { appliedKey, clearApplied, readApplied } from "../utils/applied";
import { factorText } from "../utils/factorText";
import { ComparisonPage } from "../pages/ComparisonPage";
import { getComparisonReport, type ComparisonReport } from "../services/reportApi";
import { getMonthlyWeather, type Recommendation } from "../services/weatherAdviceApi";

vi.mock("../services/reportApi", () => ({ getComparisonReport: vi.fn() }));
vi.mock("../services/weatherAdviceApi", () => ({ getMonthlyWeather: vi.fn() }));
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.resetAllMocks();
});

function Picker({ future = false }) {
  const [month, select] = useMonthQuery("2026-12", future);
  return (
    <button onClick={() => select("2026-11")}>
      {month}
      {useLocation().search}
    </button>
  );
}
it("updates the URL without removing other parameters", () => {
  render(
    <MemoryRouter initialEntries={["/?month=2026-12&x=1"]}>
      <Picker />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("button").textContent).toBe("2026-11?month=2026-11&x=1");
});
it("corrects future report links but preserves future planning", () => {
  const view = render(
    <MemoryRouter initialEntries={["/?month=2027-01"]}>
      <Picker />
    </MemoryRouter>,
  );
  expect(screen.getByRole("button").textContent).toBe("2026-12?month=2026-12");
  view.unmount();
  render(
    <MemoryRouter initialEntries={["/?month=2027-01"]}>
      <Picker future />
    </MemoryRouter>,
  );
  expect(screen.getByRole("button").textContent).toBe("2027-01?month=2027-01");
});
it("isolates applied recommendations by user and period", () => {
  const item = {
    relevantPeriod: "2026-11",
    recommendationGroup: "GENERAL",
    ruleSetVersion: "V1",
    recommendationId: "1",
  } as Recommendation;
  for (const id of ["1", "11"]) localStorage.setItem(appliedKey(id, item), "1");
  expect(readApplied(appliedKey("1", { ...item, relevantPeriod: "2026-12" }))).toBe(false);
  clearApplied("1");
  expect(readApplied(appliedKey("1", item))).toBe(false);
  expect(readApplied(appliedKey("11", item))).toBe(true);
});
it("preserves unknown factor sources", () => {
  expect(factorText("Turkiye")).toBe("Türkiye");
  expect(factorText("New source")).toBe("New source");
});
it("requests missing weather once per month and reloads the report", async () => {
  const report: ComparisonReport = {
    month: "2020-11",
    resourceType: "ELECTRICITY",
    status: "AVAILABLE",
    unit: "kWh",
    currentQuantity: "100",
    limitations: [],
    additionalComparisons: [],
    primaryComparison: {
      baselineType: "PREVIOUS_MONTH",
      baselineMonths: ["2020-10"],
      metric: "PER_PERSON",
      currentValue: "25",
      referenceValue: "20",
      absoluteChange: "5",
      percentageChange: "25",
      unit: "kWh",
      dailyMetric: "DAILY_PER_PERSON",
      currentDailyValue: "0.83",
      referenceDailyValue: "0.65",
      dailyPercentageChange: null,
      currentMonthlyHdd: null,
      referenceMonthlyHdd: null,
      hddMetric: "DAILY_NORMALIZED",
      currentHdd: null,
      referenceHdd: null,
      hddChangePercent: null,
      comparable: true,
      limitations: ["WEATHER_UNAVAILABLE"],
    },
  };
  vi.mocked(getComparisonReport)
    .mockResolvedValueOnce(report)
    .mockResolvedValue({
      ...report,
      primaryComparison: {
        ...report.primaryComparison!,
        currentHdd: "15.03",
        referenceHdd: "7.97",
        limitations: [],
      },
    });
  render(
    <MemoryRouter initialEntries={["/?month=2020-11"]}>
      <ComparisonPage />
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByText("HDD için hava verilerini getir"));
  expect(await screen.findByText("15,03 / 7,97")).toBeTruthy();
  expect(vi.mocked(getMonthlyWeather).mock.calls).toEqual([["2020-11"], ["2020-10"]]);
  expect(screen.queryByText("HDD için hava verilerini getir")).toBeNull();
});
