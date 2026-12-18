import {
  describe,
  it,
  expect,
} from "vitest";

import {
  calculateDailyHdd,
  calculateMonthlyHdd,
} from "../../src/modules/weather/hdd";

describe("Heating Degree Days", () => {
  it("calculates HDD for freezing temperature", () => {
    expect(calculateDailyHdd(-5)).toBe(23);
  });

  it("calculates HDD at zero degrees", () => {
    expect(calculateDailyHdd(0)).toBe(18);
  });

  it("calculates HDD at exactly 15 degrees", () => {
    expect(calculateDailyHdd(15)).toBe(3);
  });

  it("returns zero above 15 degrees", () => {
    expect(calculateDailyHdd(16)).toBe(0);
  });

  it("preserves missing temperature", () => {
    expect(calculateDailyHdd(null)).toBeNull();
  });

  it("calculates a complete monthly HDD", () => {
    const temperatures =
      Array(30).fill(-5);

    const result =
      calculateMonthlyHdd(temperatures, 30);

    expect(result.totalHdd).toBe(690);
    expect(result.validDays).toBe(30);
    expect(result.isComplete).toBe(true);
  });

  it("rejects incomplete monthly comparison", () => {
    const temperatures:
      Array<number | null> =
      Array(30).fill(-5);

    temperatures[0] = null;

    const result =
      calculateMonthlyHdd(temperatures, 30);

    expect(result.totalHdd).toBeNull();
    expect(result.partialHdd).toBe(667);
    expect(result.validDays).toBe(29);
    expect(result.isComplete).toBe(false);
  });

  it("rejects an incorrect number of days", () => {
    expect(() =>
      calculateMonthlyHdd(
        Array(29).fill(0),
        30
      )
    ).toThrow("INVALID_DAY_COUNT");
  });
});