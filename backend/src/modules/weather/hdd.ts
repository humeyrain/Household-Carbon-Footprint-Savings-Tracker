import Decimal from "decimal.js";

export const HDD_METHOD = "EUROSTAT_15_18";

export function calculateDailyHdd(
  meanTemperature: number | null
): number | null {
  if (meanTemperature === null) {
    return null;
  }

  if (!Number.isFinite(meanTemperature)) {
    throw new Error("INVALID_TEMPERATURE");
  }

  if (meanTemperature > 15) {
    return 0;
  }

  return new Decimal(18)
    .minus(meanTemperature)
    .toNumber();
}

export interface MonthlyHddResult {
  totalHdd: number | null;
  partialHdd: number | null;

  expectedDays: number;
  validDays: number;

  isComplete: boolean;
}

export function calculateMonthlyHdd(
  temperatures: Array<number | null>,
  expectedDays: number
): MonthlyHddResult {
  if (
    !Number.isInteger(expectedDays) ||
    expectedDays < 28 ||
    expectedDays > 31
  ) {
    throw new Error("INVALID_MONTH_LENGTH");
  }

  if (temperatures.length !== expectedDays) {
    throw new Error("INVALID_DAY_COUNT");
  }

  let total = new Decimal(0);
  let validDays = 0;

  for (const temperature of temperatures) {
    const hdd =
      calculateDailyHdd(temperature);

    if (hdd === null) {
      continue;
    }

    total = total.plus(hdd);
    validDays++;
  }

  const isComplete =
    validDays === expectedDays;

  return {
    totalHdd:
      isComplete ? total.toNumber() : null,

    partialHdd:
      validDays > 0 ? total.toNumber() : null,

    expectedDays,
    validDays,
    isComplete,
  };
}