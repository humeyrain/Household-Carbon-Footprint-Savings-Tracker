import type { HistoricalItem } from "../services/reportApi";
import type { ResourceType } from "../services/consumptionApi";

export const resourceNames: Record<ResourceType, string> = {
  ELECTRICITY: "Elektrik",
  NATURAL_GAS: "Doğal gaz",
  WATER: "Su",
};
export function displayUnit(unit: string): string {
  return unit === "Sm3" ? "Sm³" : unit === "m3" ? "m³" : unit;
}
export function formatDecimal(value: string | null, digits = 2): string {
  if (value === null || !/^-?\d+(\.\d+)?$/.test(value)) return "—";
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = value.replace("-", "").split(".");
  const scale = 10n ** BigInt(digits);
  const padded = fraction.padEnd(digits + 1, "0");
  let scaled = BigInt(whole) * scale + BigInt(padded.slice(0, digits) || "0");
  if (Number(padded[digits]) >= 5) scaled += 1n;
  const integer = (scaled / scale).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const rest = digits ? "," + (scaled % scale).toString().padStart(digits, "0") : "";
  return (negative && scaled !== 0n ? "−" : "") + integer + rest;
}
// Only trim zeros after the decimal separator. Never group editable values.
function trimFraction(text: string) {
  return text.replace(/(,[0-9]*?[1-9])0+$|,0+$/, "$1");
}
export function decimalInput(value?: string | null) {
  return trimFraction((value ?? "").replace(".", ","));
}
export function formatQuantity(value: string | null) {
  return trimFraction(formatDecimal(value, 3));
}
export const hddHelp =
  "Isıtma derece-gün (HDD), dış hava sıcaklığına göre ısıtma ihtiyacını gösterir. Değer yükseldikçe beklenen ısıtma ihtiyacı artar.";
export function percentage(value: string | null): string {
  return value === null ? "—" : formatDecimal(value) + "%";
}
export function monthLabel(month: string): string {
  const names = [
    "Oca",
    "Şub",
    "Mar",
    "Nis",
    "May",
    "Haz",
    "Tem",
    "Ağu",
    "Eyl",
    "Eki",
    "Kas",
    "Ara",
  ];
  const [year, m] = month.split("-");
  return (names[Number(m) - 1] ?? m) + " " + year;
}
export function chartValues(items: HistoricalItem[]): Array<number | null> {
  return items.map((item) => {
    if (
      item.completeness !== "COMPLETE" ||
      item.periodStatus === "FUTURE" ||
      item.totalEstimatedEmissions === null
    )
      return null;
    const amount = Number(item.totalEstimatedEmissions);
    return Number.isFinite(amount) && amount >= 0 ? amount : null;
  });
}
export const baselineLabels: Record<string, string> = {
  PREVIOUS_MONTH: "Önceki ay",
  PREVIOUS_THREE_VALID_MONTHS: "Önceki üç geçerli ay",
  LIMITED_HISTORY: "Sınırlı geçmiş",
  RECENT_VALID_MONTH: "Yakın geçmişteki geçerli ay",
  PREVIOUS_YEAR_SAME_MONTH: "Geçen yılın aynı ayı",
};
export const limitationLabels: Record<string, string> = {
  MONTH_CONTEXT_NOT_FOUND: "Aylık hane profili bulunamadı.",
  CONSUMPTION_MISSING: "Seçilen kaynak için tüketim kaydı eksik.",
  FULL_MONTH_COMPARISON_REQUIRES_CLOSED_MONTH: "Karşılaştırma için ay kapanmalıdır.",
  NO_VALID_REFERENCE: "Geçerli geçmiş tüketim verisi yok.",
  NO_COMPARABLE_REFERENCE: "Karşılaştırılabilir referans yok.",
  HOUSEHOLD_CONTEXT_CHANGED: "Referans dönemin hane koşulları farklı.",
  MEMBER_COUNT_CHANGED: "Hane kişi sayısı değişmiş.",
  EQUIPMENT_OR_GARDEN_CHANGED: "Isıtıcı, klima veya bahçe özellikleri değişmiş.",
  MONTH_LENGTH_DIFFERS: "Ayların uzunluğu farklı. Günlük ortalamaları karşılaştırın.",
  ZERO_REFERENCE: "Referans sıfır olduğu için yüzde değişimi hesaplanamaz.",
  WEATHER_UNAVAILABLE: "Karşılaştırmaya uygun HDD verisi yok.",
};
