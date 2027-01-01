import { formatDecimal, formatQuantity } from "./reportFormat";
import type { GoalReport } from "../services/goalSavingsApi";

export function parseGoalTarget(input: string): string | null {
  const value = input.trim().replace(",", ".");
  if (!/^\d{1,17}(\.\d{1,3})?$/.test(value) || !/[1-9]/.test(value)) return null;
  return value;
}
export const goalStatusLabels: Record<GoalReport["status"], string> = {
  MET: "Hedef karşılandı",
  EXCEEDED: "Hedef aşıldı",
  PENDING: "Değerlendirme bekliyor",
  NO_GOAL: "Hedef belirlenmedi",
};
export function reductionLabel(value: string | null, unit: string, digits = 2): string {
  if (value === null || !/^-?\d+(\.\d+)?$/.test(value)) return "Hesaplanamadı";
  const magnitude = value.replace(/^-/, "");
  const formatted = digits === 3 ? formatQuantity(magnitude) : formatDecimal(magnitude, digits);
  if (!/[1-9]/.test(magnitude)) return formatted + " " + unit + " · Değişim yok";
  const direction = value.startsWith("-") ? "artış" : "azalış";
  if (!/[1-9]/.test(formatted)) return "Yuvarlama hassasiyetinin altında " + direction;
  return formatted + " " + unit + " " + direction;
}
