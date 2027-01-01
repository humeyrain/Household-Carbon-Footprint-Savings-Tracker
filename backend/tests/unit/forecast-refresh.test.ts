import { it, vi, expect, afterEach } from "vitest";
const { query, parse } = vi.hoisted(() => ({ query: vi.fn(), parse: vi.fn() }));
vi.mock("../../src/db/pool", () => ({ getPool: () => ({ query }) }));
vi.mock("../../src/modules/weather/weather-data", async (imp) => ({
  ...(await imp<object>()),
  parseForecast: parse,
}));
import { forecastExpiry, getForecast } from "../../src/modules/weather/weather.service";
import { localToday, shiftDay } from "../../src/modules/weather/weather-data";
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("expires at Istanbul midnight across a year boundary", () => {
  expect(forecastExpiry(new Date("2026-12-31T20:30Z")).toISOString()).toBe(
    "2026-12-31T21:00:00.000Z",
  );
  expect(forecastExpiry(new Date("2027-01-01T09:00Z")).toISOString()).toBe(
    "2027-01-01T12:00:00.000Z",
  );
});
it("isolates outages, avoids stale data and coalesces retries after cooldown", async () => {
  vi.useFakeTimers();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const today = localToday();
  const payload = {
    days: [0, 1, 2].map((i) => ({ date: shiftDay(today, i) })),
    hours: Array(72).fill({}),
    complete: true,
  };
  const expired = { payload, expiresAt: new Date(Date.now() - 1) };
  query.mockImplementation(async (sql: string) => {
    if (sql.includes("weather_locations")) return { rows: [{ id: 1 }] };
    if (sql.includes("INSERT")) throw Object.assign(new Error("private detail"), { code: "42501" });
    return { rows: [expired] };
  });
  parse.mockReturnValue(payload);
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response("", { status: 503 }))
    .mockImplementation(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetcher);
  expect(await getForecast()).toMatchObject({ availability: "EXPIRED", days: [] });
  await getForecast();
  expect(fetcher).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(31000);
  const results = await Promise.all([getForecast(), getForecast()]);
  expect(fetcher).toHaveBeenCalledTimes(2);
  for (const r of results)
    expect(r).toMatchObject({ availability: "AVAILABLE", days: payload.days });
  expect(warn).toHaveBeenCalledWith("forecast_refresh", "write", "42501");
  expect(JSON.stringify(warn.mock.calls)).not.toContain("private detail");
});
