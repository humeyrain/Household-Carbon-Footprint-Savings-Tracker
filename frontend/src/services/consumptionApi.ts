import { apiRequest } from "./apiClient";
export const resourceTypes = ["ELECTRICITY", "NATURAL_GAS", "WATER"] as const;
export type ResourceType = (typeof resourceTypes)[number];

export interface ConsumptionRecord {
  id: string;
  month: string;
  resourceType: ResourceType;
  quantity: string;
  unit: string;
  emissionFactorId: string;
  estimatedEmissions: string;
}
export interface ConsumptionList {
  month: string;
  periodStatus: "CLOSED" | "OPEN" | "FUTURE";
  records: ConsumptionRecord[];
  completeness: {
    status: "MISSING_CONTEXT" | "INCOMPLETE" | "COMPLETE";
    missingResources: ResourceType[] | null;
  };
}

export function getConsumption(month: string) {
  return apiRequest<ConsumptionList>("/api/consumption?month=" + encodeURIComponent(month));
}
export function createConsumption(month: string, resourceType: ResourceType, quantity: string) {
  return apiRequest<ConsumptionRecord>("/api/consumption", {
    method: "POST",
    body: JSON.stringify({ month, resourceType, quantity }),
  });
}
export function updateConsumption(id: string, quantity: string) {
  return apiRequest<ConsumptionRecord>("/api/consumption/" + encodeURIComponent(id), {
    method: "PUT",
    body: JSON.stringify({ quantity }),
  });
}
export function deleteConsumption(id: string) {
  return apiRequest<void>("/api/consumption/" + encodeURIComponent(id), { method: "DELETE" });
}
