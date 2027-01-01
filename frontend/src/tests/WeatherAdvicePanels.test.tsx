// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ForecastPanel, MonthlyWeatherPanel } from "../components/WeatherPanels";
import { AdvicePage, ForecastAdvicePanel } from "../pages/AdvicePage";
import {
  getForecast,
  getMonthlyWeather,
  getHistoricalAdvice,
  getForecastAdvice,
} from "../services/weatherAdviceApi";
import type { Forecast, MonthlyWeather, Recommendation } from "../services/weatherAdviceApi";

vi.mock("../services/weatherAdviceApi", () => ({
  getForecast: vi.fn(),
  getMonthlyWeather: vi.fn(),
  getHistoricalAdvice: vi.fn(),
  getForecastAdvice: vi.fn(),
}));
const monthly: MonthlyWeather = {
  month: "2026-01",
  location: {
    code: "ERZURUM_CENTER",
    cityName: "Erzurum",
    latitude: 39.9,
    longitude: 41.27,
    timezone: "Europe/Istanbul",
  },
  source: "Open-Meteo",
  sourceDataset: "ERA5",
  dataType: "HISTORICAL",
  availability: "PARTIAL",
  expectedDays: 31,
  availableDays: 20,
  isComplete: false,
  metricCoverage: { hdd: { validDays: 20, expectedDays: 31 } },
  averageTemperature: null,
  minimumTemperature: null,
  maximumTemperature: null,
  totalPrecipitationMm: null,
  totalRainfallMm: null,
  totalSnowfallCm: null,
  snowfallDays: null,
  frostDays: null,
  averageDaylightSeconds: null,
  averageDailyMaxWindKmh: null,
  totalHdd: null,
  hddMethod: "EUROSTAT_15_18",
  calculatedAt: null,
};
const forecast: Forecast = {
  availability: "AVAILABLE",
  source: "Open-Meteo",
  timezone: "Europe/Istanbul",
  locationCode: "ERZURUM_CENTER",
  dataType: "FORECAST",
  fetchedAt: "2026-01-01T00:00:00Z",
  expiresAt: "2000-01-01T00:00:00Z",
  hours: [],
  current: null,
  days: [
    {
      date: "2026-01-01",
      temperatureMean: -5,
      temperatureMin: -10,
      temperatureMax: 0,
      precipitationMm: 0,
      rainfallMm: 0,
      snowfallCm: 0,
      windSpeedMaxKmh: 10,
    },
  ],
};
const advice: Recommendation = {
  recommendationId: "HEAT-001",
  category: "HEATING",
  title: "Isı kayıplarını azaltın",
  description: "Isı kayıplarını kontrol edin.",
  priority: 1,
  triggeringRuleIds: ["NG-01"],
  recommendationGroup: "HISTORICAL",
  relevantPeriod: "2026-01",
  reason: "HDD artmış olabilir.",
  sourceReference: "S-04",
  ruleSetVersion: "V1",
};
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);
describe("Weather and advice views", () => {
  it("shows a separate verified archive without treating ERA5 as complete", async () => {
    vi.mocked(getMonthlyWeather).mockResolvedValueOnce({
      ...monthly,
      month: "2026-12",
      availableDays: 27,
      preview: {
        ...monthly,
        month: "2026-12",
        isComplete: true,
        availableDays: 31,
        totalHdd: "713.10",
        saved: true,
        sourceDataset: "Best Match",
      },
    });
    render(<MonthlyWeatherPanel month="2026-12" />);
    expect(await screen.findByText("713,10 °C·gün")).toBeTruthy();
    expect(screen.getByText(/27\/31/)).toBeTruthy();
  });
  it("avoids empty metrics on January first", async () => {
    vi.mocked(getMonthlyWeather).mockResolvedValueOnce({
      ...monthly,
      month: "2027-01",
      today: "2027-01-01",
      availableDays: 0,
      availability: "UNAVAILABLE",
    });
    render(<MonthlyWeatherPanel month="2027-01" />);
    expect(await screen.findByText(/Ayın ilk günü/)).toBeTruthy();
    expect(screen.queryByText("Toplam kar")).toBeNull();
  });
  it("shows partial coverage without replacing missing HDD by zero", async () => {
    vi.mocked(getMonthlyWeather).mockResolvedValue(monthly);
    render(<MonthlyWeatherPanel month="2026-01" />);
    expect(await screen.findByText("Kısmi veri")).toBeTruthy();
    expect(screen.getByText("Erzurum merkez · 2026-01 · 20/31 gün")).toBeTruthy();
    expect(screen.queryByText("0,00 °C·gün")).toBeNull();
  });
  it("shows the actual HDD returned by the API", async () => {
    vi.mocked(getMonthlyWeather).mockResolvedValue({
      ...monthly,
      availability: "AVAILABLE",
      isComplete: true,
      availableDays: 31,
      totalHdd: "706.00",
    });
    render(<MonthlyWeatherPanel month="2026-01" />);
    expect(await screen.findByText("706,00 °C·gün")).toBeTruthy();
  });
  it("does not display expired forecast days", async () => {
    vi.mocked(getForecast).mockResolvedValue(forecast);
    render(<ForecastPanel />);
    expect(await screen.findByText("Tahminin süresi doldu")).toBeTruthy();
    expect(screen.queryByText("2026-01-01")).toBeNull();
  });
  it("renders dated forecast only while valid", async () => {
    vi.mocked(getForecast).mockResolvedValue({
      ...forecast,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    });
    render(<ForecastPanel />);
    expect(await screen.findByText("2026-01-01")).toBeTruthy();
    expect(screen.getByText("Kar: 0,00 cm")).toBeTruthy();
  });
  it("renders the backend recommendation and triggers refresh explicitly", async () => {
    vi.mocked(getHistoricalAdvice).mockResolvedValue({
      month: "2020-01",
      ruleSetVersion: "V1",
      decisions: [],
      recommendations: [advice],
    });
    render(
      <MemoryRouter initialEntries={["/advice?month=2020-01"]}>
        <AdvicePage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Isı kayıplarını azaltın")).toBeTruthy();
    expect(getHistoricalAdvice).toHaveBeenCalledWith("2020-01", false);
    fireEvent.click(
      screen.getByRole("button", { name: "Referans ayların hava verilerini getir ve değerlendir" }),
    );
    await waitFor(() => expect(getHistoricalAdvice).toHaveBeenCalledWith("2020-01", true));
  });
  it("does not interpret missing advice as guaranteed savings", async () => {
    vi.mocked(getHistoricalAdvice).mockResolvedValue({
      month: "2020-01",
      ruleSetVersion: "V1",
      decisions: [],
      recommendations: [],
    });
    render(
      <MemoryRouter initialEntries={["/advice?month=2020-01"]}>
        <AdvicePage />
      </MemoryRouter>,
    );
    expect(
      await screen.findByText(
        "Bu dönem için gösterilecek öneri yok. Tüketim ve hane kayıtlarını kontrol edin.",
      ),
    ).toBeTruthy();
  });
  it("suppresses expired forecast recommendations", async () => {
    vi.mocked(getForecastAdvice).mockResolvedValue({
      availability: "AVAILABLE",
      ruleSetVersion: "V1",
      decisions: [],
      recommendations: [
        { ...advice, recommendationGroup: "FORECAST", validUntil: "2000-01-01T00:00:00Z" },
      ],
    });
    render(<ForecastAdvicePanel />);
    expect(
      await screen.findByText(
        "Güncel ve geçerli bir tahmin önerisi bulunmuyor. Süresi dolan öneriler gösterilmez.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText(advice.title)).toBeNull();
  });
});
