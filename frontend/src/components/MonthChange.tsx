import { useCallback } from "react";
import { getHistoryReport } from "../services/reportApi";
import { useReportQuery } from "../hooks/useReportQuery";
import { formatDecimal } from "../utils/reportFormat";

// Açık ayda yüzde verilmez: ay bitmeden yapılan karşılaştırma yanıltıcı olur.
export function MonthChange({ month }: { month: string }) {
  const loader = useCallback(() => getHistoryReport(month, 6), [month]);
  const { result } = useReportQuery(loader);
  if (result.status !== "ready") return null;
  const items = result.data.items ?? [];
  const index = items.findIndex(item => item.month === month);
  const current = items[index];
  const previous = items[index - 1];
  if (!current || !previous || previous.completeness !== "COMPLETE" || previous.totalEstimatedEmissions === null)
    return <em className="carbon-change">Geçen ayın tam kaydı yok</em>;
  const before = Number(previous.totalEstimatedEmissions);
  if (current.periodStatus !== "CLOSED" || current.totalEstimatedEmissions === null || !before)
    return <em className="carbon-change">Geçen ay: {formatDecimal(previous.totalEstimatedEmissions)} kg CO₂e · karşılaştırma ay kapanınca</em>;
  const change = (Number(current.totalEstimatedEmissions) - before) / before * 100;
  const direction = change > 0 ? "up" : change < 0 ? "down" : "same";
  return <em className="carbon-change" data-direction={direction}>
    {change > 0 ? "↑" : change < 0 ? "↓" : "="} %{Math.abs(change).toFixed(1).replace(".", ",")} geçen aya göre
  </em>;
}
