import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getMonthlyWeather,
  getForecast,
  getHistoricalAdvice,
  getForecastAdvice,
} from "../services/weatherAdviceApi";
import { metric, validUntil } from "../utils/weatherFormat";

afterEach(() => vi.unstubAllGlobals());
function mockResponse(data: unknown) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify({ success: true, data }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
describe("Weather and advice API", () => {
  it("reads the selected month", async () => {
    const mock = mockResponse({ availability: "PARTIAL", totalHdd: null });
    expect(await getMonthlyWeather("2026-01")).toEqual({ availability: "PARTIAL", totalHdd: null });
    expect(mock.mock.calls[0][0]).toBe("/api/weather/monthly?month=2026-01");
  });
  it("loads forecast separately", async () => {
    const mock = mockResponse({ availability: "AVAILABLE", days: [] });
    await getForecast();
    expect(mock.mock.calls[0][0]).toBe("/api/weather/forecast");
  });
  it("uses cached weather by default for advice", async () => {
    const mock = mockResponse({ recommendations: [] });
    await getHistoricalAdvice("2026-01");
    expect(mock.mock.calls[0][0]).toBe("/api/advice?month=2026-01");
  });
  it("requests weather refresh explicitly", async () => {
    const mock = mockResponse({ recommendations: [] });
    await getHistoricalAdvice("2026-01", true);
    expect(mock.mock.calls[0][0]).toBe("/api/advice?month=2026-01&refreshWeather=1");
  });
  it("loads forecast advice separately", async () => {
    const mock = mockResponse({ recommendations: [] });
    await getForecastAdvice();
    expect(mock.mock.calls[0][0]).toBe("/api/advice/forecast");
  });
  it("keeps unavailable weather distinct from zero", () => {
    expect(metric(null, "cm")).toBe("—");
    expect(metric(0, "cm")).toBe("0,00 cm");
    expect(metric(-3.25, "°C")).toBe("−3,25 °C");
  });
  it("rejects expired or invalid forecast validity", () => {
    const now = Date.parse("2026-01-01T12:00:00Z");
    expect(validUntil("2026-01-01T12:00:00Z", now)).toBe(false);
    expect(validUntil("invalid", now)).toBe(false);
    expect(validUntil(null, now)).toBe(false);
    expect(validUntil("2026-01-01T12:01:00Z", now)).toBe(true);
  });
});
it("uses a credential-free fallback only for unavailable data and requests private advice", async () => {
  const response = (data: unknown) => new Response(JSON.stringify({ success: true, data }));
  const mock = vi
    .fn()
    .mockResolvedValueOnce(response({ availability: "EXPIRED" }))
    .mockResolvedValueOnce(new Response('{"daily":{}}'))
    .mockResolvedValueOnce(response({ availability: "AVAILABLE", recommendations: [] }));
  vi.stubGlobal("fetch", mock);
  expect((await getForecastAdvice()).availability).toBe("AVAILABLE");
  expect(mock.mock.calls[1][0]).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?/);
  expect(mock.mock.calls[1][1]).toMatchObject({
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  expect(mock.mock.calls[2][0]).toBe("/api/weather/forecast/preview?view=advice");
  expect(mock.mock.calls[2][1].body).toBe('{"daily":{}}');
});
it("keeps expired data unavailable when provider fails", async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(
      new Response('{"success":true,"data":{"availability":"EXPIRED","days":[]}}'),
    )
    .mockRejectedValueOnce(new Error("offline"));
  vi.stubGlobal("fetch", mock);
  expect(await getForecast()).toEqual({ availability: "EXPIRED", days: [] });
});
