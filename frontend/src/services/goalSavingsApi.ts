import { apiRequest } from "./apiClient";
import type { ResourceType } from "./consumptionApi";
import type { ComparisonReport } from "./reportApi";

export interface GoalReport {
  progress?: {
    percent: string;
    difference: string;
    direction: "AT_LIMIT" | "OVER" | "UNDER";
  } | null;
  month: string;
  targetKgCo2e: string | null;
  currentEstimatedEmissions: string | null;
  status: "MET" | "EXCEEDED" | "PENDING" | "NO_GOAL";
  periodStatus: "CLOSED" | "OPEN" | "FUTURE";
  consumptionCompleteness: "MISSING_CONTEXT" | "INCOMPLETE" | "COMPLETE";
}
export interface SavingsItem {
  resourceType: ResourceType;
  unit: string;
  status: ComparisonReport["status"];
  baselineType: string | null;
  baselineMonths: string[];
  comparisonMetric: "HOUSEHOLD_TOTAL" | "PER_PERSON" | null;
  referenceValue: string | null;
  currentValue: string | null;
  observedReduction: string | null;
  householdObservedReduction: string | null;
  estimatedEmissionReduction: string | null;
  factorVersions: string[];
  limitations: string[];
}
export interface SavingsReport {
  month: string;
  resources: SavingsItem[];
  combinedEstimatedEmissionReduction: string | null;
  emissionUnit: string;
  combinedBaselineMonths: string[];
  limitations: string[];
  explanation: string;
}
export function getGoal(month: string) {
  return apiRequest<GoalReport>("/api/goals?" + new URLSearchParams({ month }));
}
export function saveGoal(month: string, targetKgCo2e: string) {
  return apiRequest<GoalReport>("/api/goals/" + encodeURIComponent(month), {
    method: "PUT",
    body: JSON.stringify({ targetKgCo2e }),
  });
}
export function getSavings(month: string) {
  return apiRequest<SavingsReport>("/api/reports/savings?" + new URLSearchParams({ month }));
}
