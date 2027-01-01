import { apiRequest, ApiError } from "./apiClient";

export const heatingTypes = ["NATURAL_GAS", "CENTRAL", "ELECTRIC", "STOVE", "OTHER"] as const;
export type HeatingType = (typeof heatingTypes)[number];

export interface HouseholdFields {
  members: number;
  hasGas: boolean;
  heatingType: HeatingType;
  gasIncludesHeating: boolean;
  usesElectricHeater: boolean;
  usesAirConditioner: boolean;
  hasGarden: boolean;
}
export type HouseholdProfile = {
  [K in keyof HouseholdFields]: HouseholdFields[K] | null;
} & { id: string; profileCompleted: boolean };
export type MonthlyProfile = HouseholdFields & { id: string; month: string };

export function getHousehold() {
  return apiRequest<HouseholdProfile>("/api/household");
}
export function saveHousehold(fields: HouseholdFields) {
  return apiRequest<HouseholdProfile>("/api/household", {
    method: "PUT",
    body: JSON.stringify(fields),
  });
}
export async function getMonthlyProfile(month: string): Promise<MonthlyProfile | null> {
  try {
    return await apiRequest<MonthlyProfile>("/api/household/months/" + encodeURIComponent(month));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
export async function saveMonthlyProfile(month: string, fields: HouseholdFields) {
  const result = await apiRequest<MonthlyProfile | { profile: MonthlyProfile }>(
    "/api/household/months/" + encodeURIComponent(month),
    {
      method: "PUT",
      body: JSON.stringify(fields),
    },
  );
  return "profile" in result ? result.profile : result;
}
