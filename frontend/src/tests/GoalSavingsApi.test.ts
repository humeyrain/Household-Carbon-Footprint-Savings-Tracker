import { afterEach, describe, expect, it, vi } from "vitest";
import { getGoal, getSavings, saveGoal } from "../services/goalSavingsApi";
import { parseGoalTarget, reductionLabel } from "../utils/goalSavingsFormat";
afterEach(() => vi.unstubAllGlobals());
function response(data: unknown) {
  const mock = vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify({ success: true, data }), { status: 200 }));
  vi.stubGlobal("fetch", mock);
  return mock;
}
describe("Goal and savings API", () => {
  it("loads the chosen goal month", async () => {
    const mock = response({ status: "NO_GOAL" });
    expect(await getGoal("2026-12")).toEqual({ status: "NO_GOAL" });
    expect(mock.mock.calls[0][0]).toBe("/api/goals?month=2026-12");
  });
  it("saves target as a decimal string with request protection", async () => {
    const mock = response({ targetKgCo2e: "450.125" });
    await saveGoal("2026-12", "450.125");
    const [url, options] = mock.mock.calls[0];
    expect(url).toBe("/api/goals/2026-12");
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body)).toEqual({ targetKgCo2e: "450.125" });
    expect(options.headers.get("X-Carbon-Request")).toBe("1");
  });
  it("requests savings from the server", async () => {
    const mock = response({ combinedEstimatedEmissionReduction: null });
    expect(await getSavings("2026-11")).toEqual({ combinedEstimatedEmissionReduction: null });
    expect(mock.mock.calls[0][0]).toBe("/api/reports/savings?month=2026-11");
  });
  it("accepts positive decimal strings and normalizes comma", () => {
    expect(parseGoalTarget("450,125")).toBe("450.125");
    expect(parseGoalTarget("0.001")).toBe("0.001");
  });
  it("rejects zero, negatives and excessive precision", () => {
    for (const value of ["", "0", "0.000", "-1", "1.0011", "1e2", "123456789012345678", "Infinity"])
      expect(parseGoalTarget(value)).toBeNull();
  });
  it("distinguishes positive savings, increase, zero and missing", () => {
    expect(reductionLabel("12.50", "kg CO₂e")).toBe("12,50 kg CO₂e azalış");
    expect(reductionLabel("-10.5", "kg CO₂e")).toBe("10,50 kg CO₂e artış");
    expect(reductionLabel("0", "kg CO₂e")).toBe("0,00 kg CO₂e · Değişim yok");
    expect(reductionLabel(null, "kg CO₂e")).toBe("Hesaplanamadı");
    expect(reductionLabel("-0.0001", "kg CO₂e")).toBe("Yuvarlama hassasiyetinin altında artış");
  });
});
