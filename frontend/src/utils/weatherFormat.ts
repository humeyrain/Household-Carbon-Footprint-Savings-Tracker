import { useEffect, useState } from "react";
import type { Availability, MetricValue } from "../services/weatherAdviceApi";
import { formatDecimal } from "./reportFormat";

export const availabilityLabels: Record<Availability, string> = {
  AVAILABLE: "Mevcut",
  PARTIAL: "Kısmi veri",
  UNAVAILABLE: "Veri mevcut değil",
  EXPIRED: "Tahminin süresi doldu",
};
export function metric(value: MetricValue, unit = "", digits = 2) {
  if (value === null) return "—";
  const formatted = formatDecimal(String(value), digits);
  return formatted === "—" || !unit ? formatted : formatted + " " + unit;
}
export function validUntil(expiry: string | null | undefined, now: number) {
  return !!expiry && Number.isFinite(Date.parse(expiry)) && Date.parse(expiry) > now;
}
export function localTimestamp(value: string | null | undefined) {
  if (!value || !Number.isFinite(Date.parse(value))) return "—";
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
export function useClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}
