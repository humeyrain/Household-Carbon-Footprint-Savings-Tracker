import { apiRequest } from "./apiClient";
import type { ResourceType } from "./consumptionApi";

export type CompletenessStatus = "MISSING_CONTEXT" | "INCOMPLETE" | "COMPLETE";
export type PeriodStatus = "OPEN" | "CLOSED" | "FUTURE";
export interface ReportResource {
  resourceType: ResourceType;
  unit: string;
  quantity: string | null;
  estimatedEmissions: string | null;
  status: "MISSING_CONTEXT" | "MISSING" | "NOT_APPLICABLE" | "RECORDED";
  emissionFactor: {
    id: string;
    value: string;
    version: string;
    sourceName: string;
    sourceUrl: string;
    geographicalScope: string;
    limitations: string;
  } | null;
}
interface ReportValues {
  month: string;
  periodStatus: PeriodStatus;
  emissionUnit: string;
  members: number | null;
  hasGas: boolean | null;
  resources: ReportResource[];
  availableSubtotalEstimatedEmissions: string | null;
  totalEstimatedEmissions: string | null;
  perPersonEstimatedEmissions: string | null;
  weatherAvailability: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE";
}
export interface MonthlyReport extends ReportValues {
  completeness: { status: CompletenessStatus; missingResources: ResourceType[] | null };
}
export interface HistoricalItem extends ReportValues {
  completeness: CompletenessStatus;
  missingResources: ResourceType[] | null;
}
export interface HistoryReport {
  endMonth: string;
  months: number;
  items: HistoricalItem[];
}

export interface ComparisonDetail {
  baselineType: string;
  baselineMonths: string[];
  metric: "HOUSEHOLD_TOTAL" | "PER_PERSON";
  currentValue: string;
  referenceValue: string;
  absoluteChange: string;
  percentageChange: string | null;
  unit: string;
  dailyMetric: "DAILY_HOUSEHOLD" | "DAILY_PER_PERSON";
  currentDailyValue: string;
  referenceDailyValue: string;
  dailyPercentageChange: string | null;
  currentMonthlyHdd: string | null;
  referenceMonthlyHdd: string | null;
  hddMetric: "MONTHLY" | "DAILY_NORMALIZED";
  currentHdd: string | null;
  referenceHdd: string | null;
  hddChangePercent: string | null;
  comparable: boolean;
  limitations: string[];
}
export interface ComparisonReport {
  month: string;
  resourceType: ResourceType;
  unit: string;
  currentQuantity: string | null;
  status:
    | "AVAILABLE"
    | "MISSING_CONTEXT"
    | "NOT_APPLICABLE"
    | "MISSING_RESOURCE"
    | "OPEN_PERIOD"
    | "NO_HISTORY"
    | "NO_COMPARABLE_HISTORY";
  primaryComparison: ComparisonDetail | null;
  additionalComparisons: ComparisonDetail[];
  limitations: string[];
}

export function getMonthlyReport(month: string) {
  return apiRequest<MonthlyReport>("/api/reports/monthly?" + new URLSearchParams({ month }));
}
export function getHistoryReport(endMonth: string, months: 6 | 12) {
  return apiRequest<HistoryReport>(
    "/api/reports/history?" + new URLSearchParams({ endMonth, months: String(months) }),
  );
}
export function getComparisonReport(month: string, resourceType: ResourceType) {
  return apiRequest<ComparisonReport>(
    "/api/reports/comparison?" + new URLSearchParams({ month, resourceType }),
  );
}
