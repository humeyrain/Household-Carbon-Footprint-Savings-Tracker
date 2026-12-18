import {
  describe,
  it,
  expect,
} from "vitest";

import {
  householdProfileSchema,
} from "../../src/modules/household/household.validation";

import {
  consumptionSchema,
} from "../../src/modules/consumption/consumption.validation";

import {
  goalSchema,
} from "../../src/modules/goals/goal.validation";

import {
  getCurrentMonth,
  getDaysInMonth,
  isClosedMonth,
  isFutureMonth,
  toDatabaseMonth,
} from "../../src/utils/calendar";

describe("Household validation", () => {
  const validProfile = {
    members: 4,
    hasGas: true,
    heatingType: "NATURAL_GAS",
    gasIncludesHeating: true,
    usesElectricHeater: false,
    usesAirConditioner: false,
    hasGarden: false,
  };

  it("accepts a valid household", () => {
    expect(
      householdProfileSchema.safeParse(validProfile).success
    ).toBe(true);
  });

  it("rejects zero household members", () => {
    expect(
      householdProfileSchema.safeParse({
        ...validProfile,
        members: 0,
      }).success
    ).toBe(false);
  });

  it("rejects more than 30 members", () => {
    expect(
      householdProfileSchema.safeParse({
        ...validProfile,
        members: 31,
      }).success
    ).toBe(false);
  });

  it("rejects incompatible gas heating", () => {
    expect(
      householdProfileSchema.safeParse({
        ...validProfile,
        hasGas: false,
      }).success
    ).toBe(false);
  });

  it("accepts central heating without gas", () => {
    expect(
      householdProfileSchema.safeParse({
        ...validProfile,
        hasGas: false,
        heatingType: "CENTRAL",
        gasIncludesHeating: false,
      }).success
    ).toBe(true);
  });
});

describe("Calendar utilities", () => {
  it("handles leap years", () => {
    expect(getDaysInMonth("2028-02")).toBe(29);
  });

  it("handles non-leap years", () => {
    expect(getDaysInMonth("2027-02")).toBe(28);
  });

  it("handles 30-day months", () => {
    expect(getDaysInMonth("2026-11")).toBe(30);
  });

  it("handles 31-day months", () => {
    expect(getDaysInMonth("2026-12")).toBe(31);
  });

  it("rejects invalid months", () => {
    expect(() =>
      getDaysInMonth("2026-13")
    ).toThrow("INVALID_MONTH");
  });

  it("converts a month for PostgreSQL", () => {
    expect(
      toDatabaseMonth("2026-11")
    ).toBe("2026-11-01");
  });

  it("uses Istanbul timezone at month boundary", () => {
    expect(
      getCurrentMonth(
        new Date("2026-11-30T22:00:00Z")
      )
    ).toBe("2026-12");
  });

  it("detects a closed month", () => {
    expect(
      isClosedMonth(
        "2026-11",
        new Date("2026-12-15T12:00:00Z")
      )
    ).toBe(true);
  });

  it("detects a future month", () => {
    expect(
      isFutureMonth(
        "2027-01",
        new Date("2026-12-15T12:00:00Z")
      )
    ).toBe(true);
  });
});

describe("Consumption validation", () => {
  const validRecord = {
    month: getCurrentMonth(),
    resourceType: "ELECTRICITY",
    quantity: "150.125",
  };

  it("accepts valid consumption", () => {
    expect(
      consumptionSchema.safeParse(validRecord).success
    ).toBe(true);
  });

  it("accepts zero consumption", () => {
    expect(
      consumptionSchema.safeParse({
        ...validRecord,
        quantity: "0",
      }).success
    ).toBe(true);
  });

  it("rejects negative consumption", () => {
    expect(
      consumptionSchema.safeParse({
        ...validRecord,
        quantity: "-5",
      }).success
    ).toBe(false);
  });

  it("rejects excessive decimal precision", () => {
    expect(
      consumptionSchema.safeParse({
        ...validRecord,
        quantity: "10.1234",
      }).success
    ).toBe(false);
  });

  it("rejects unsupported resource types", () => {
    expect(
      consumptionSchema.safeParse({
        ...validRecord,
        resourceType: "PETROL",
      }).success
    ).toBe(false);
  });

  it("rejects future consumption", () => {
    expect(
      consumptionSchema.safeParse({
        ...validRecord,
        month: "9999-12",
      }).success
    ).toBe(false);
  });
});

describe("Goal validation", () => {
  const validGoal = {
    month: getCurrentMonth(),
    targetKgCo2e: "200.500",
  };

  it("accepts a positive goal", () => {
    expect(
      goalSchema.safeParse(validGoal).success
    ).toBe(true);
  });

  it("rejects a zero goal", () => {
    expect(
      goalSchema.safeParse({
        ...validGoal,
        targetKgCo2e: "0",
      }).success
    ).toBe(false);
  });

  it("rejects negative goals", () => {
    expect(
      goalSchema.safeParse({
        ...validGoal,
        targetKgCo2e: "-10",
      }).success
    ).toBe(false);
  });

  it("rejects historical goal updates", () => {
    expect(
      goalSchema.safeParse({
        ...validGoal,
        month: "2000-01",
      }).success
    ).toBe(false);
  });

  it("rejects excessive target precision", () => {
    expect(
      goalSchema.safeParse({
        ...validGoal,
        targetKgCo2e: "100.1234",
      }).success
    ).toBe(false);
  });
});