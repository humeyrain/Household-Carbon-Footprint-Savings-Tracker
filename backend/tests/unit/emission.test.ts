import { describe, it, expect } from "vitest";

import {
  calculateResourceEmission,
  calculateMonthlyFootprint,
  formatEmission,
} from "../../src/modules/calculation/emission.service";

describe("Emission calculations", () => {
  it("calculates electricity emissions", () => {
    const result = calculateResourceEmission({
      resourceType: "ELECTRICITY",
      quantity: "200",
      factor: "0.469",
    });

    expect(result.toFixed(2)).toBe("93.80");
  });

  it("calculates monthly and per-person emissions", () => {
    const result = calculateMonthlyFootprint({
      members: 4,
      hasGas: true,

      records: [
        {
          resourceType: "ELECTRICITY",
          quantity: "200",
          factor: "0.469",
        },
        {
          resourceType: "NATURAL_GAS",
          quantity: "50",
          factor: "1.9356417234",
        },
        {
          resourceType: "WATER",
          quantity: "12",
          factor: "0.149",
        },
      ],
    });

    expect(result.isComplete).toBe(true);

    expect(formatEmission(result.totalKgCo2e)).toBe("192.37");

    expect(formatEmission(result.perPersonKgCo2e)).toBe("48.09");
  });

  it("rejects negative consumption", () => {
    expect(() =>
      calculateResourceEmission({
        resourceType: "WATER",
        quantity: "-1",
        factor: "0.149",
      }),
    ).toThrow("INVALID_QUANTITY");
  });

  it("rejects excessive decimal precision", () => {
    expect(() =>
      calculateResourceEmission({
        resourceType: "WATER",
        quantity: "1.1234",
        factor: "0.149",
      }),
    ).toThrow("INVALID_QUANTITY");
  });

  it("accepts zero consumption", () => {
    const result = calculateResourceEmission({
      resourceType: "ELECTRICITY",
      quantity: "0",
      factor: "0.469",
    });

    expect(result.toFixed(2)).toBe("0.00");
  });

  it("distinguishes missing consumption from zero", () => {
    const result = calculateMonthlyFootprint({
      members: 4,
      hasGas: false,

      records: [
        {
          resourceType: "ELECTRICITY",
          quantity: "0",
          factor: "0.469",
        },
      ],
    });

    expect(result.isComplete).toBe(false);
    expect(result.totalKgCo2e).toBeNull();
    expect(result.perPersonKgCo2e).toBeNull();

    expect(result.missingResources).toContain("WATER");
  });

  it("rejects gas records for households without gas", () => {
    expect(() =>
      calculateMonthlyFootprint({
        members: 2,
        hasGas: false,

        records: [
          {
            resourceType: "NATURAL_GAS",
            quantity: "50",
            factor: "1.9356417234",
          },
        ],
      }),
    ).toThrow("GAS_NOT_APPLICABLE");
  });
});

describe("Input bounds and missing totals", () => {
  const r = { resourceType: "ELECTRICITY" as const, quantity: "100", factor: "0.462" };
  it.each(["0", "-1", "0.1234567890123", ""])("rejects invalid factor %s", (factor) => {
    expect(() => calculateResourceEmission({ ...r, factor })).toThrow("INVALID_EMISSION_FACTOR");
  });
  it.each([0, 31, 1.5])("rejects household size %s", (members) => {
    expect(() => calculateMonthlyFootprint({ members, hasGas: false, records: [] })).toThrow(
      "INVALID_MEMBER_COUNT",
    );
  });
  it("rejects duplicates and unavailable gas", () => {
    expect(() => calculateMonthlyFootprint({ members: 1, hasGas: false, records: [r, r] })).toThrow(
      "DUPLICATE_RESOURCE",
    );
    expect(() =>
      calculateMonthlyFootprint({
        members: 1,
        hasGas: false,
        records: [{ ...r, resourceType: "NATURAL_GAS" }],
      }),
    ).toThrow("GAS_NOT_APPLICABLE");
    expect(formatEmission(null)).toBeNull();
  });
});
