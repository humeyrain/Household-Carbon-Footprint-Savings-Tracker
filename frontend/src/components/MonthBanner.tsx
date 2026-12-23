import { useCallback } from "react";
import { getMonthlyReport } from "../services/reportApi";
import { useReportQuery } from "../hooks/useReportQuery";
import { formatDecimal } from "../utils/reportFormat";

const names = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export function MonthBanner({ month }: { month: string }) {
  const loader = useCallback(() => getMonthlyReport(month), [month]);
  const { result } = useReportQuery(loader);
  const total = result.status === "ready" && result.data.completeness?.status === "COMPLETE"
    ? result.data.totalEstimatedEmissions : null;
  const [year, number] = month.split("-");
  return <div className="carbon-banner">
    <p>{names[Number(number) - 1]} {year}
      <strong>{total ? formatDecimal(total) + " kg CO₂e" : "Kayıtlarını tamamla"}</strong>
      <span>{total ? "hanenin bu ayki tahmini karbon ayak izi" : "aylık ayak izini görmek için"}</span></p>
  </div>;
}
