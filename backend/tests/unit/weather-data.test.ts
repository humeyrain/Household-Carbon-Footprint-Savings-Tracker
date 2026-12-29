import { describe, it, expect } from "vitest";
import {
  aggregate,
  parseDaily,
  DAILY_FIELDS,
  fields,
  dayRange,
  REGION,
  parseForecast,
} from "../../src/modules/weather/weather-data";
const dates = dayRange("2024-02-01", "2024-02-29");
function sample(ds = dates) {
  const daily: Record<string, unknown> = { time: ds };
  for (const k of fields)
    daily[k] = ds.map(() =>
      k === "temperature_2m_mean"
        ? -2
        : k === "temperature_2m_min"
          ? -5
          : k === "temperature_2m_max"
            ? 1
            : k === "daylight_duration"
              ? 36000
              : k === "wind_speed_10m_max"
                ? 20
                : 1,
    );
  return {
    latitude: 39.9,
    longitude: 41.27,
    timezone: REGION.timezone,
    daily_units: { time: "iso8601", ...DAILY_FIELDS },
    daily,
  };
}
describe("Weather input and coverage", () => {
  it("aggregates leap February with snowfall, frost and HDD", () => {
    const m = aggregate("2024-02", parseDaily(sample(), dates));
    expect(m.expectedDays).toBe(29);
    expect(m.totalHdd).toBe("580.00");
    expect(m.snowfallDays).toBe(29);
    expect(m.frostDays).toBe(29);
    expect(m.totalRainfallMm).toBe("29.000");
    expect(m.isComplete).toBe(true);
  });
  it("does not convert missing temperature or snowfall to zero", () => {
    const raw = sample();
    (raw.daily.temperature_2m_mean as unknown[])[0] = null;
    (raw.daily.snowfall_sum as unknown[])[0] = null;
    const m = aggregate("2024-02", parseDaily(raw, dates));
    expect(m.totalHdd).toBeNull();
    expect(m.snowfallDays).toBeNull();
    expect(m.totalRainfallMm).toBe("29.000");
    expect(m.metricCoverage.hdd.validDays).toBe(28);
    expect(m.isComplete).toBe(false);
  });
  it("rejects wrong timezone, units, dates, and temperature order", () => {
    expect(() => parseDaily({ ...sample(), timezone: "UTC" }, dates)).toThrow();
    expect(() =>
      parseDaily(
        { ...sample(), daily_units: { ...sample().daily_units, snowfall_sum: "mm" } },
        dates,
      ),
    ).toThrow();
    const raw = sample();
    raw.daily.time = ["2024-02-01"];
    expect(() => parseDaily(raw, dates)).toThrow();
    const invalid = sample();
    (invalid.daily.temperature_2m_min as number[])[0] = 50;
    expect(() => parseDaily(invalid, dates)).toThrow();
  });
  it("does not treat an incomplete calendar period as complete", () => {
    const partial = dates.slice(0, 20);
    const m = aggregate("2024-02", parseDaily(sample(partial), partial));
    expect(m.availableDays).toBe(20);
    expect(m.totalHdd).toBeNull();
    expect(m.totalPrecipitationMm).toBeNull();
  });
  it("validates 72 local hourly forecast records", () => {
    const ds = dates.slice(0, 3),
      raw = sample(ds),
      time = ds.flatMap((d) =>
        Array.from({ length: 24 }, (_, i) => d + "T" + String(i).padStart(2, "0") + ":00"),
      );
    const hourly: Record<string, unknown> = { time };
    for (const k of ["temperature_2m", "precipitation", "rain", "snowfall", "wind_speed_10m"])
      hourly[k] = time.map(() => 1);
    const full = {
      ...raw,
      hourly,
      hourly_units: {
        time: "iso8601",
        temperature_2m: "°C",
        precipitation: "mm",
        rain: "mm",
        snowfall: "cm",
        wind_speed_10m: "km/h",
      },
    };
    expect(parseForecast(full, ds[0]).hours).toHaveLength(72);
    expect(() =>
      parseForecast({ ...full, hourly: { ...hourly, time: time.slice(1) } }, ds[0]),
    ).toThrow();
  });
});
