import { useCallback } from "react";
import { ConsumptionHistory } from "./ConsumptionHistory";
import { getHistoryReport } from "../services/reportApi";
import { useReportQuery } from "../hooks/useReportQuery";
import { chartValues, formatDecimal, monthLabel, resourceNames } from "../utils/reportFormat";
import type { HistoricalItem } from "../services/reportApi";

export function HistoryChart({ items }: { items: HistoricalItem[] }) {
  const values = chartValues(items);
  const maximum = Math.max(1, ...values.map((value) => value ?? 0));
  const hasData = values.some((value) => value !== null);
  return (
    <>
      {hasData ? (
        <figure className="carbon-history-figure">
          <figcaption>Toplam tahmini emisyon (kg CO₂e)</figcaption>
          <div
            className="carbon-history-scroll"
            tabIndex={0}
            role="region"
            aria-label="Geçmiş emisyon grafiği"
          >
            <div
              className="carbon-history-bars"
              style={{ gridTemplateColumns: "repeat(" + items.length + ", minmax(64px, 1fr))" }}
            >
              {items.map((item, index) => {
                const value = values[index];
                return (
                  <div className="carbon-history-column" key={item.month}>
                    <span className="carbon-bar-value">
                      {value === null ? "—" : formatDecimal(item.totalEstimatedEmissions)}
                    </span>
                    <div className="carbon-bar-track">
                      {value === null ? (
                        <span className="carbon-bar-missing" aria-hidden="true" />
                      ) : (
                        <span
                          className={
                            "carbon-bar-fill" +
                            (item.periodStatus === "OPEN" ? " carbon-bar-open" : "")
                          }
                          style={{
                            height:
                              value === 0 ? "2px" : Math.max(1, (value / maximum) * 100) + "%",
                          }}
                          aria-hidden="true"
                        >
                          {item.resources?.map((part) => (
                            <span
                              key={part.resourceType}
                              className="carbon-bar-part"
                              data-part={part.resourceType}
                              style={{ flexGrow: Number(part.estimatedEmissions ?? 0) }}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                    <span>{monthLabel(item.month)}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="carbon-legend" aria-hidden="true">
            {(["ELECTRICITY", "NATURAL_GAS", "WATER"] as const).map((type) => (
              <span key={type}>
                <i data-part={type} />
                {resourceNames[type]}
              </span>
            ))}
          </div>
        </figure>
      ) : (
        <p className="carbon-muted" role="status">
          Henüz çizilebilecek tam aylık emisyon kaydı bulunmuyor.
        </p>
      )}
      {hasData && values.includes(null) && (
        <p className="carbon-muted">Kesikli çizgi eksik veriyi gösterir.</p>
      )}
      <details className="carbon-details">
        <summary>Tabloyu göster</summary>
        <div
          className="carbon-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Geçmiş emisyon tablosu"
        >
          <table className="carbon-report-table">
            <caption>Geçmiş ayların emisyon verileri</caption>
            <thead>
              <tr>
                <th>Ay</th>
                <th>Durum</th>
                <th>Toplam (kg CO₂e)</th>
                <th>Kişi başı (kg CO₂e)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.month}>
                  <th scope="row">{monthLabel(item.month)}</th>
                  <td>
                    {item.completeness === "MISSING_CONTEXT"
                      ? "Hane profili yok"
                      : item.completeness === "INCOMPLETE"
                        ? "Eksik"
                        : item.periodStatus === "OPEN"
                          ? "Ay devam ediyor"
                          : "Tamamlandı"}
                  </td>
                  <td>
                    {formatDecimal(
                      item.completeness === "COMPLETE" ? item.totalEstimatedEmissions : null,
                    )}
                  </td>
                  <td>
                    {formatDecimal(
                      item.completeness === "COMPLETE" ? item.perPersonEstimatedEmissions : null,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
export function HistoryPanel({
  month,
  months,
  children,
  showConsumption = false,
}: {
  month: string;
  months: 6 | 12;
  children?: (items?: HistoricalItem[]) => React.ReactNode;
  showConsumption?: boolean;
}) {
  const loader = useCallback(() => getHistoryReport(month, months), [month, months]);
  const { result, retry } = useReportQuery(loader);
  return (
    <>
      {children?.(result.status === "ready" ? result.data.items : undefined)}
      <section className="carbon-card">
        <h3>Son {months} ay</h3>
        {result.status === "loading" ? (
          <p role="status">Geçmiş dönem raporu yükleniyor...</p>
        ) : result.status === "error" ? (
          <>
            <p className="carbon-error" role="alert">
              {result.message}
            </p>
            <button className="carbon-secondary" onClick={retry}>
              Geçmiş raporu tekrar yükle
            </button>
          </>
        ) : (
          <>
            <HistoryChart items={result.data.items} />
            {showConsumption && <ConsumptionHistory items={result.data.items} />}
          </>
        )}
      </section>
    </>
  );
}
