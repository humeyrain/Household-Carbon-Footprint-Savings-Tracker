import { expect, it } from "vitest";
import { decimalInput, displayUnit, formatDecimal, formatQuantity } from "../utils/reportFormat";
import { parseGoalTarget } from "../utils/goalSavingsFormat";

it("keeps exact amounts and distinguishes zero from missing data", () => {
  expect(formatQuantity(null)).toBe("—");
  expect(formatQuantity("0.000")).toBe("0");
  expect(formatQuantity("100.000")).toBe("100");
  expect(formatQuantity("1000.010")).toBe("1.000,01");
  expect(formatQuantity("0.001")).toBe("0,001");
  expect(formatDecimal("46.20")).toBe("46,20");
});
it("round trips goal inputs without grouping or floating point conversion", () => {
  expect(decimalInput("350.000")).toBe("350");
  expect(decimalInput("12.500")).toBe("12,5");
  expect(parseGoalTarget(decimalInput("12345678901234567.123"))).toBe("12345678901234567.123");
});
it("displays the correct cubic units", () => {
  expect(displayUnit("Sm3")).toBe("Sm³");
  expect(displayUnit("m3")).toBe("m³");
});
