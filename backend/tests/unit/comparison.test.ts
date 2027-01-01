import { describe, it, expect } from "vitest";
import { compareRows } from "../../src/modules/reports/comparison.service";
import type { ComparisonRow } from "../../src/modules/reports/comparison.service";
const row = (
  month: string,
  quantity: string | null,
  extra: Partial<ComparisonRow> = {},
): ComparisonRow => ({
  month,
  quantity,
  members: 4,
  hasGas: true,
  heatingType: "NATURAL_GAS",
  gasIncludesHeating: true,
  locationId: "1",
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
  totalHdd: null,
  hddMethod: null,
  ...extra,
});
describe("Historical baseline and consumption", () => {
  it("prefers same month in previous year and retains previous month", () => {
    const r = compareRows(
      "2026-11",
      "NATURAL_GAS",
      [row("2026-11", "260"), row("2026-10", "180"), row("2025-11", "200")],
      "2026-12",
    );
    expect(r.primaryComparison?.baselineType).toBe("PREVIOUS_YEAR_SAME_MONTH");
    expect(r.primaryComparison?.percentageChange).toBe("30");
    expect(r.additionalComparisons[0].baselineType).toBe("PREVIOUS_MONTH");
  });
  it("identifies older gas baseline honestly and handles zero denominator", () => {
    const r = compareRows(
      "2026-11",
      "NATURAL_GAS",
      [row("2026-11", "10"), row("2026-09", "0")],
      "2026-12",
    );
    expect(r.primaryComparison?.baselineType).toBe("RECENT_VALID_MONTH");
    expect(r.primaryComparison?.percentageChange).toBeNull();
    expect(r.primaryComparison?.absoluteChange).toBe("10");
  });
  it("uses previous three valid per-person values and skips missing resource", () => {
    const r = compareRows(
      "2026-11",
      "ELECTRICITY",
      [
        row("2026-11", "240"),
        row("2026-10", "100", { members: 2 }),
        row("2026-09", null),
        row("2026-08", "200"),
        row("2026-07", "200"),
      ],
      "2026-12",
    );
    expect(r.primaryComparison?.baselineMonths).toEqual(["2026-10", "2026-08", "2026-07"]);
    expect(r.primaryComparison?.referenceValue).toBe("50");
    expect(r.primaryComparison?.percentageChange).toBe("20");
  });
  it("uses limited history for water and never compares an open period", () => {
    const rows = [row("2026-11", "20"), row("2026-10", "10")];
    expect(compareRows("2026-11", "WATER", rows, "2026-12").primaryComparison?.baselineType).toBe(
      "LIMITED_HISTORY",
    );
    expect(compareRows("2026-11", "WATER", rows, "2026-11").primaryComparison).toBeNull();
  });
  it("avoids heating conclusions when heating context changed", () => {
    const r = compareRows(
      "2026-11",
      "NATURAL_GAS",
      [
        row("2026-11", "100"),
        row("2025-11", "50", { heatingType: "CENTRAL", gasIncludesHeating: false }),
      ],
      "2026-12",
    );
    expect(r.primaryComparison).toBeNull();
    expect(r.additionalComparisons[0].limitations).toContain("HOUSEHOLD_CONTEXT_CHANGED");
  });
  it("daily-normalizes HDD when month lengths differ and leaves missing weather null", () => {
    const a = row("2026-11", "100", { totalHdd: "600", hddMethod: "EUROSTAT_15_18" }),
      b = row("2026-10", "50", { totalHdd: "620", hddMethod: "EUROSTAT_15_18" });
    const r = compareRows("2026-11", "NATURAL_GAS", [a, b], "2026-12");
    expect(r.primaryComparison?.hddMetric).toBe("DAILY_NORMALIZED");
    expect(r.primaryComparison?.hddChangePercent).toBe("0");
    expect(
      compareRows("2026-11", "NATURAL_GAS", [a, { ...b, totalHdd: null }], "2026-12")
        .primaryComparison?.hddChangePercent,
    ).toBeNull();
  });
});
