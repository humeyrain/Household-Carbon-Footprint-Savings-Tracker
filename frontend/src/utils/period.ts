export function currentErzurumMonth(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return year + "-" + month;
}
// Planning and historical lookup accept valid four-digit calendar months.
export function isCalendarMonth(month: string): boolean {
  return /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month);
}
// Observed consumption and reports never accept future months.
export function isAllowedMonth(month: string, current = currentErzurumMonth()): boolean {
  return isCalendarMonth(month) && month <= current;
}
export function validQuantity(quantity: string): boolean {
  return /^\d{1,15}(\.\d{1,3})?$/.test(quantity);
}
