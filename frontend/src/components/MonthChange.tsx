import type { HistoricalItem } from "../services/reportApi";
import { formatDecimal } from "../utils/reportFormat";

export function MonthChange({ month, items }: { month: string; items: HistoricalItem[] }) {
  const index = items.findIndex((item) => item.month === month);
  const current = items[index];
  const previous = items[index - 1];
  if (
    !current ||
    !previous ||
    previous.completeness !== "COMPLETE" ||
    previous.totalEstimatedEmissions === null
  )
    return null;
  const before = Number(previous.totalEstimatedEmissions);
  if (current.periodStatus !== "CLOSED" || current.totalEstimatedEmissions === null || !before)
    return (
      <em className="carbon-change">
        Geçen ay: {formatDecimal(previous.totalEstimatedEmissions)} kg CO₂e
      </em>
    );
  const change = ((Number(current.totalEstimatedEmissions) - before) / before) * 100;
  const direction = change > 0 ? "up" : change < 0 ? "down" : "same";
  return (
    <em className="carbon-change" data-direction={direction}>
      {change > 0 ? "↑" : change < 0 ? "↓" : "="} %{Math.abs(change).toFixed(1).replace(".", ",")}{" "}
      geçen aya göre
    </em>
  );
}
