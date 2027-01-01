import { apiRequest } from "./apiClient";
import type { ResourceType } from "./consumptionApi";

export type Availability = "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "EXPIRED";
export type MetricValue = string | number | null;
export interface MonthlyWeather {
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
export function getForecast() {
  return apiRequest<Forecast>("/api/weather/forecast", { signal: AbortSignal.timeout(30000) });
}
export function getHistoricalAdvice(month: string, refreshWeather = false) {
  const query = new URLSearchParams({ month });
  if (refreshWeather) query.set("refreshWeather", "1");
  return apiRequest<HistoricalAdvice>("/api/advice?" + query, {
    signal: AbortSignal.timeout(refreshWeather ? 120000 : 15000),
  });
}
export function getForecastAdvice() {
  return apiRequest<ForecastAdvice>("/api/advice/forecast", { signal: AbortSignal.timeout(30000) });
}
