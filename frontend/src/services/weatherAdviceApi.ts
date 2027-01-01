import { apiRequest } from "./apiClient";
import type { ResourceType } from "./consumptionApi";

export type Availability = "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "EXPIRED";
export type MetricValue = string | number | null;
export interface MonthlyWeather {
  today?: string;
  preview?:
    | (Omit<MonthlyWeather, "preview" | "location" | "source" | "dataType" | "availability"> & {
        saved: boolean;
      })
    | null;
  month: string;
  location: {
    code: string;
    cityName: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  source: string;
  sourceDataset: string;
  dataType: "HISTORICAL";
  availability: Availability;
  expectedDays: number;
  availableDays: number;
  isComplete: boolean;
  metricCoverage: Record<string, { validDays: number; expectedDays: number }>;
  averageTemperature: MetricValue;
  minimumTemperature: MetricValue;
  maximumTemperature: MetricValue;
  totalPrecipitationMm: MetricValue;
  totalRainfallMm: MetricValue;
  totalSnowfallCm: MetricValue;
  snowfallDays: MetricValue;
  frostDays: MetricValue;
  averageDaylightSeconds: MetricValue;
  averageDailyMaxWindKmh: MetricValue;
  totalHdd: MetricValue;
  hddMethod: string;
  calculatedAt: string | null;
}
export interface ForecastDay {
  date: string;
  temperatureMean: number | null;
  temperatureMin: number | null;
  temperatureMax: number | null;
  precipitationMm: number | null;
  rainfallMm: number | null;
  snowfallCm: number | null;
  windSpeedMaxKmh: number | null;
}
export interface Forecast {
  availability: Availability;
  source: string;
  timezone: string;
  locationCode: string;
  dataType: "FORECAST";
  fetchedAt: string | null;
  expiresAt: string | null;
  days: ForecastDay[];
  hours: Array<{
    time: string;
    temperature: number | null;
    precipitationMm: number | null;
    rainfallMm: number | null;
    snowfallCm: number | null;
    windSpeedKmh: number | null;
  }>;
  current: {
    time: string;
    temperature: number | null;
    precipitationMm: number | null;
    windSpeedKmh: number | null;
  } | null;
}
export interface Recommendation {
  recommendationId: string;
  category: string;
  title: string;
  description: string;
  priority: number;
  triggeringRuleIds: string[];
  recommendationGroup: "GENERAL" | "HISTORICAL" | "FORECAST";
  relevantPeriod: string;
  reason: string;
  sourceReference: string;
  ruleSetVersion: string;
  validFrom?: string;
  validUntil?: string;
}
export interface Decision {
  ruleId: string;
  decisionCode: string;
  explanation?: string;
  resourceType?: ResourceType;
  baselineType?: string | null;
  baselineMonths?: string[];
  currentValue?: string | null;
  referenceValue?: string | null;
  percentageChange?: string | null;
  householdContextLimitations?: string[];
  relevantWeatherIndicators?: {
    currentMonthlyHdd: string | null;
    referenceMonthlyHdd: string | null;
    hddChangePercent: string | null;
  };
  validUntil?: string;
}
export interface HistoricalAdvice {
  month: string;
  ruleSetVersion: string;
  decisions: Decision[];
  recommendations: Recommendation[];
}
export interface ForecastAdvice {
  expiresAt?: string | null;
  source?: string;
  availability: Availability;
  ruleSetVersion: string;
  decisions: Decision[];
  recommendations: Recommendation[];
}
export function getMonthlyWeather(month: string) {
  return apiRequest<MonthlyWeather>("/api/weather/monthly?" + new URLSearchParams({ month }), {
    signal: AbortSignal.timeout(30000),
  });
}

// Only public city coordinates go to the provider. No Carbon Tracker credentials or profile.
const providerUrl =
  "https://api.open-meteo.com/v1/forecast?latitude=39.9&longitude=41.27&timezone=Europe%2FIstanbul&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm&daily=temperature_2m_mean%2Ctemperature_2m_min%2Ctemperature_2m_max%2Cprecipitation_sum%2Crain_sum%2Csnowfall_sum%2Cwind_speed_10m_max%2Cdaylight_duration&forecast_days=3&current=temperature_2m%2Cprecipitation%2Cwind_speed_10m&hourly=temperature_2m%2Cprecipitation%2Crain%2Csnowfall%2Cwind_speed_10m";
let pending: Promise<string> | undefined;
let waitUntil = 0;
async function loadPublicWeather() {
  if (Date.now() < waitUntil) throw new Error("WAIT");
  const response = await fetch(providerUrl, {
    signal: AbortSignal.timeout(12000),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) {
    if (response.status === 429) {
      const retry = response.headers.get("retry-after");
      const seconds = Number(retry);
      const until =
        retry && !Number.isFinite(seconds) ? Date.parse(retry) : Date.now() + 1000 * seconds;
      waitUntil = Math.max(Date.now() + 300000, until || 0);
    }
    throw new Error("NO_FORECAST");
  }
  return JSON.stringify(await response.json());
}
async function forecastRequest<T extends Forecast | ForecastAdvice>(
  path: string,
  view: "advice" | "weather",
) {
  const primary = await apiRequest<T>(path, { signal: AbortSignal.timeout(30000) });
  if (primary.availability !== "EXPIRED" && primary.availability !== "UNAVAILABLE") return primary;
  try {
    pending ??= loadPublicWeather().finally(() => {
      pending = undefined;
    });
    const body = await pending;
    return await apiRequest<T>("/api/weather/forecast/preview?view=" + view, {
      method: "POST",
      body,
    });
  } catch {
    return primary;
  }
}
export function getForecast() {
  return forecastRequest<Forecast>("/api/weather/forecast", "weather");
}
export function getHistoricalAdvice(month: string, refreshWeather = false) {
  const query = new URLSearchParams({ month });
  if (refreshWeather) query.set("refreshWeather", "1");
  return apiRequest<HistoricalAdvice>("/api/advice?" + query, {
    signal: AbortSignal.timeout(refreshWeather ? 120000 : 15000),
  });
}
export function getForecastAdvice() {
  return forecastRequest<ForecastAdvice>("/api/advice/forecast", "advice");
}
