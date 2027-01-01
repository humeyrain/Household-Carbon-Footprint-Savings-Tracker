import { describe, it, expect } from "vitest";
import { evaluateAdvice, evaluateForecast } from "../../src/modules/advice/advice.engine";
import { compareRows } from "../../src/modules/reports/comparison.service";
import type { ComparisonRow } from "../../src/modules/reports/comparison.service";
import type { Context, ForecastInput } from "../../src/modules/advice/advice.engine";
const c: Context = {
  hasGas: true,
  heatingType: "NATURAL_GAS",
  gasIncludesHeating: true,
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
};
const row = (
  month: string,
  quantity: string | null,
  extra: Partial<ComparisonRow> = {},
): ComparisonRow => ({
  ...c,
  month,
  quantity,
  members: 4,
  locationId: "1",
  totalHdd: "100",
  hddMethod: "EUROSTAT_15_18",
  ...extra,
});
const gas = (quantity: string, extra: Partial<ComparisonRow> = {}) =>
  evaluateAdvice("2026-11", c, [
    compareRows(
      "2026-11",
      "NATURAL_GAS",
      [row("2026-11", quantity, extra), row("2025-11", "100")],
      "2026-12",
    ),
  ]);
describe("Personalized decision rules", () => {
  it("classifies high gas increase with higher, similar and lower HDD", () => {
    expect(gas("130", { totalHdd: "130" }).decisions[0].ruleId).toBe("NG-01");
    expect(gas("130", { totalHdd: "100" }).decisions[0].ruleId).toBe("NG-02");
    expect(gas("130", { totalHdd: "60" }).decisions[0].ruleId).toBe("NG-03");
  });
  it("does not treat exactly 20 percent as a high increase", () => {
    expect(gas("120").decisions[0].ruleId).toBe("NG-12");
  });
  it("does not assume absent HDD equals zero", () => {
    expect(gas("130", { totalHdd: null }).decisions[0].ruleId).toBe("NG-08");
  });
  it("returns missing or inapplicable gas before weather reasoning", () => {
    const noGas = { ...c, hasGas: false, gasIncludesHeating: false, heatingType: "CENTRAL" };
    const r = evaluateAdvice("2026-11", noGas, [
      compareRows("2026-11", "NATURAL_GAS", [row("2026-11", null, noGas)], "2026-12"),
    ]);
    expect(r.decisions[0].ruleId).toBe("NG-10");
    expect(r.recommendations).toHaveLength(0);
  });
  it("does not compare open periods", () => {
    const r = evaluateAdvice("2026-11", c, [
      compareRows(
        "2026-11",
        "ELECTRICITY",
        [row("2026-11", "200"), row("2026-10", "100")],
        "2026-11",
      ),
    ]);
    expect(r.decisions[0].ruleId).toBe("CMP-02");
  });
  it("deduplicates and filters garden and equipment recommendations", () => {
    const context = { ...c, usesElectricHeater: true, heatingType: "ELECTRIC" };
    const rs = [
      compareRows(
        "2026-11",
        "ELECTRICITY",
        [row("2026-11", "200", { ...context, totalHdd: "300" }), row("2026-10", "100", context)],
        "2026-12",
      ),
      compareRows("2026-11", "WATER", [row("2026-11", "20"), row("2026-10", "10")], "2026-12"),
    ];
    const r = evaluateAdvice("2026-11", context, rs, {
      ELECTRICITY: {
        hotProportionIncreased: true,
        daylightChangePercent: "-20",
        hotWithinDryStreak: null,
      },
      WATER: {
        hotWithinDryStreak: true,
        daylightChangePercent: null,
        hotProportionIncreased: null,
      },
    });
    expect(r.recommendations.filter((x) => x.recommendationId === "ELEC-001")).toHaveLength(1);
    expect(
      r.recommendations.some((x) =>
        ["ELEC-005", "WATER-001", "WATER-002"].includes(x.recommendationId),
      ),
    ).toBe(false);
    expect(
      r.recommendations.find((x) => x.recommendationId === "ELEC-001")?.triggeringRuleIds,
    ).toContain("EL-01");
  });
  it("uses forecast only for nonexpired future intervals", () => {
    const now = new Date("2026-12-17T09:30:00Z"),
      f: ForecastInput = {
        availability: "AVAILABLE",
        expiresAt: "2026-12-17T11:00:00Z",
        days: [],
        hours: [
          {
            time: "2026-12-17T11:00",
            temperature: -10,
            rainfallMm: 10,
            snowfallCm: 10,
            windSpeedKmh: 50,
          },
          {
            time: "2026-12-17T14:00",
            temperature: -2,
            rainfallMm: 0,
            snowfallCm: 0,
            windSpeedKmh: 0,
          },
        ],
      };
    const r = evaluateForecast(c, f, now);
    expect(r.decisions.some((x) => x.ruleId === "WX-01")).toBe(true);
    expect(r.decisions.some((x) => x.ruleId === "WX-02" || x.ruleId === "WX-07")).toBe(false);
    expect(
      evaluateForecast(c, { ...f, expiresAt: "2026-12-17T08:00:00Z" }, now).recommendations,
    ).toHaveLength(0);
  });
});

describe("Rule thresholds and monthly context", () => {
  const ids = (
    type: "ELECTRICITY" | "NATURAL_GAS" | "WATER",
    qty: string | null,
    base: string | null = "100",
    ctx = c,
    current: Partial<ComparisonRow> = {},
    prior: Partial<ComparisonRow> = {},
  ) => {
    const rows = [row("2026-11", qty, { ...ctx, ...current })];
    if (base !== null) rows.push(row("2025-11", base, { ...ctx, ...prior }));
    const weather = {
      daylightChangePercent: "-11",
      hotProportionIncreased: true,
      hotWithinDryStreak: true,
    };
    return evaluateAdvice("2026-11", ctx, [compareRows("2026-11", type, rows, "2026-12")], {
      WATER: weather,
      ELECTRICITY: weather,
    }).decisions.map((d) => d.ruleId);
  };
  it.each([
    ["ELECTRICITY", null, "100", "EL-07"],
    ["WATER", null, "100", "WT-06"],
    ["NATURAL_GAS", null, "100", "NG-11"],
    ["ELECTRICITY", "100", null, "EL-06"],
    ["WATER", "100", null, "WT-04"],
    ["NATURAL_GAS", "100", null, "NG-07"],
    ["ELECTRICITY", "120", "100", "EL-08"],
    ["WATER", "120", "100", "WT-07"],
    ["ELECTRICITY", "99", "100", "EL-05"],
    ["WATER", "99", "100", "WT-03"],
    ["ELECTRICITY", "120.001", "100", "EL-04"],
    ["WATER", "120.001", "100", "WT-02"],
    ["WATER", "110", "100", "WT-05"],
    ["ELECTRICITY", "2", "0", "CMP-01"],
    ["WATER", "2", "0", "CMP-01"],
    ["NATURAL_GAS", "2", "0", "CMP-01"],
  ] as const)("%s %s compared with %s triggers %s", (type, qty, base, rule) =>
    expect(ids(type, qty, base)).toContain(rule),
  );
  it("distinguishes changes in heating conditions", () => {
    expect(ids("NATURAL_GAS", "80", "100", c, { totalHdd: "140" })).toContain("NG-04");
    expect(ids("NATURAL_GAS", "150", "100", c, {}, { totalHdd: "0" })).toContain("NG-05");
    expect(ids("NATURAL_GAS", "150", "100", c, { totalHdd: "0" }, { totalHdd: "0" })).toContain(
      "NG-13",
    );
    expect(
      ids("NATURAL_GAS", "150", "100", { ...c, gasIncludesHeating: false, heatingType: "CENTRAL" }),
    ).toContain("NG-06");
    expect(
      ids(
        "NATURAL_GAS",
        "150",
        "100",
        c,
        {},
        { gasIncludesHeating: false, heatingType: "CENTRAL" },
      ),
    ).toContain("NG-09");
  });
  it("matches garden and appliance context", () => {
    expect(ids("WATER", "130", "100", { ...c, hasGarden: true })).toContain("WT-01");
    expect(ids("ELECTRICITY", "130", "100", { ...c, usesAirConditioner: true })).toEqual(
      expect.arrayContaining(["EL-02", "EL-03"]),
    );
    expect(ids("ELECTRICITY", "130", "100", c, {}, { usesAirConditioner: true })).toContain(
      "EL-09",
    );
  });
});
describe("Three-day forecast thresholds", () => {
  const now = new Date("2026-12-17T09:30:00Z");
  const context = { ...c, hasGarden: true, usesAirConditioner: true };
  const days = ["17", "18", "19"].map((d) => ({
    date: "2026-12-" + d,
    temperatureMean: 25,
    temperatureMax: 30,
    temperatureMin: 20,
    precipitationMm: 0,
    rainfallMm: 0,
    snowfallCm: 0,
    windSpeedMaxKmh: 40,
  }));
  const input = { availability: "AVAILABLE", expiresAt: "2026-12-17T12:30:00Z", hours: [], days };
  const rules = (f: ForecastInput) =>
    evaluateForecast(context, f, now).decisions.map((d) => d.ruleId);
  it("requires all three dry days", () => {
    expect(rules(input)).toEqual(expect.arrayContaining(["WX-05", "WX-06", "WX-07"]));
    expect(rules({ ...input, days: days.slice(1) })).not.toContain("WX-05");
    expect(
      rules({ ...input, days: [{ ...days[0], precipitationMm: null }, ...days.slice(1)] }),
    ).not.toContain("WX-05");
  });
  it("detects snow, frost, cold and rain at daily limits", () => {
    expect(
      rules({
        ...input,
        days: [
          {
            ...days[1],
            temperatureMean: 0,
            temperatureMax: 2,
            temperatureMin: -1,
            precipitationMm: 6,
            snowfallCm: 5,
            rainfallMm: 1,
          },
        ],
      }),
    ).toEqual(expect.arrayContaining(["WX-01", "WX-02", "WX-03", "WX-04"]));
  });
  it("ignores an expired forecast", () =>
    expect(rules({ ...input, expiresAt: now })).toEqual(["WX-08"]));
});
