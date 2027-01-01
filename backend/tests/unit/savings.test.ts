import { describe, it, expect } from "vitest";
import { calculateSavings } from "../../src/modules/reports/savings.service";
import type { SavingsRow } from "../../src/modules/reports/savings.service";
const row = (
  month: string,
  resourceType: SavingsRow["resourceType"],
  quantity: string,
  extra: Partial<SavingsRow> = {},
): SavingsRow => ({
  month,
  resourceType,
  quantity,
  members: 4,
  hasGas: false,
  heatingType: "CENTRAL",
  gasIncludesHeating: false,
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
  locationId: "1",
  totalHdd: null,
  hddMethod: null,
  factor: "0.5",
  factorVersion: "v1",
  ...extra,
});
describe("Observed savings", () => {
  it("totals emissions only across complete common baseline", () => {
    const r = calculateSavings(
      "2026-11",
      [
        row("2026-11", "ELECTRICITY", "80"),
        row("2026-10", "ELECTRICITY", "100"),
        row("2026-11", "WATER", "8"),
        row("2026-10", "WATER", "10"),
      ],
      "2026-12",
    );
    expect(r.resources[0].observedReduction).toBe("5");
    expect(r.resources[0].householdObservedReduction).toBe("20");
    expect(r.combinedEstimatedEmissionReduction).toBe("11.00");
  });
  it("does not sum different comparison periods", () => {
    const r = calculateSavings(
      "2026-11",
      [
        row("2026-11", "ELECTRICITY", "80"),
        row("2026-10", "ELECTRICITY", "100"),
        row("2026-11", "WATER", "8"),
        row("2026-09", "WATER", "10"),
      ],
      "2026-12",
    );
    expect(r.combinedEstimatedEmissionReduction).toBeNull();
  });
  it("shows measured increases and factor-version caveat", () => {
    const r = calculateSavings(
      "2026-11",
      [
        row("2026-11", "ELECTRICITY", "120", { factorVersion: "v2" }),
        row("2026-10", "ELECTRICITY", "100"),
      ],
      "2026-12",
    );
    expect(r.resources[0].householdObservedReduction).toBe("-20");
    expect(r.resources[0].limitations).toContain("EMISSION_FACTOR_VERSION_CHANGED");
  });
  it("keeps per-person reduction but blocks household totals if membership changed", () => {
    const r = calculateSavings(
      "2026-11",
      [row("2026-11", "ELECTRICITY", "80", { members: 2 }), row("2026-10", "ELECTRICITY", "100")],
      "2026-12",
    );
    expect(r.resources[0].observedReduction).toBe("-15");
    expect(r.resources[0].estimatedEmissionReduction).toBeNull();
  });
});
