export type ResourceType =
  | "ELECTRICITY"
  | "NATURAL_GAS"
  | "WATER";

export interface ConsumptionInput {
  resourceType: ResourceType;
  quantity: string;
  factor: string;
}

export interface MonthlyFootprintInput {
  members: number;
  hasGas: boolean;
  records: ConsumptionInput[];
}

export interface MonthlyFootprintResult {
  electricityKgCo2e: string | null;
  naturalGasKgCo2e: string | null;
  waterKgCo2e: string | null;

  availableSubtotalKgCo2e: string;

  totalKgCo2e: string | null;
  perPersonKgCo2e: string | null;

  isComplete: boolean;
  missingResources: ResourceType[];
}