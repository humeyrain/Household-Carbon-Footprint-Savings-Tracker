import { lazy, Suspense, useState } from "react";
import type { ResourceType } from "../services/consumptionApi";
import type { HistoricalItem } from "../services/reportApi";
import { formatQuantity, monthLabel, resourceNames } from "../utils/reportFormat";

const HistoryChart = lazy(() => import("./HistoryChart"));
const resourceTypes: ResourceType[] = ["ELECTRICITY", "NATURAL_GAS", "WATER"];
const units: Record<ResourceType, string> = { ELECTRICITY: "kWh", NATURAL_GAS: "Sm³", WATER: "m³" };
type Reading = { quantity: string | null; label: string };

function reading(item: HistoricalItem, type: ResourceType): Reading {
  if (item.periodStatus === "FUTURE") return { quantity: null, label: "Henüz başlamadı" };
  if (item.completeness === "MISSING_CONTEXT") return { quantity: null, label: "Hane profili yok" };
  const resource = item.resources.find((r) => r.resourceType === type);
  if (resource?.status === "NOT_APPLICABLE") return { quantity: null, label: "Uygulanamaz" };
  // A recorded resource is usable even when other required resources are missing.
  if (
    resource?.status === "RECORDED" &&
    resource.quantity !== null &&
    /^\d+(\.\d{1,3})?$/.test(resource.quantity) &&
    Number.isFinite(Number(resource.quantity))
  ) {
    return { quantity: resource.quantity, label: formatQuantity(resource.quantity) };
  }
  return { quantity: null, label: "Kayıt yok" };
}

export function ConsumptionHistory({ items }: { items: HistoricalItem[] }) {
  const [type, setType] = useState<ResourceType>("ELECTRICITY");
  const readings = items.map((item) => reading(item, type));
  const maximum = Math.max(
    0,
    ...readings.map((r) => (r.quantity === null ? 0 : Number(r.quantity))),
  );
  return (
    <section className="carbon-consumption-history" aria-label="Geçmiş tüketim">
      <h4>Geçmiş tüketim grafikleri</h4>
      <label className="carbon-month">
        Grafik kaynağı
        <select value={type} onChange={(e) => setType(e.target.value as ResourceType)}>
          {resourceTypes.map((r) => (
            <option key={r} value={r}>
              {resourceNames[r]}
            </option>
          ))}
        </select>
      </label>
      <figure className="carbon-history-figure">
        <figcaption>
          {resourceNames[type]} tüketimi ({units[type]} / hane)
        </figcaption>
        <div
          className="carbon-history-scroll"
          tabIndex={0}
          aria-label={resourceNames[type] + " tüketim grafiği"}
        >
          {typeof CanvasRenderingContext2D !== "undefined" ? (
            <Suspense fallback={<p>Grafik yükleniyor…</p>}>
              <HistoryChart
                title={resourceNames[type] + " (" + units[type] + ")"}
                readings={readings}
                months={items.map(
                  (i) => monthLabel(i.month) + (i.periodStatus === "OPEN" ? " (açık)" : ""),
                )}
              />
            </Suspense>
          ) : (
            <div
              className="carbon-history-bars"
              style={{
                gridTemplateColumns: "repeat(" + Math.max(1, items.length) + ", minmax(90px, 1fr))",
              }}
            >
              {items.map((item, index) => {
                const r = readings[index];
                const value = r.quantity === null ? null : Number(r.quantity);
                return (
                  <div className="carbon-history-column" key={item.month}>
                    <span className="carbon-bar-value">{r.label}</span>
                    <div className="carbon-bar-track" aria-hidden="true">
                      {value === null ? (
                        <span className="carbon-bar-missing" />
                      ) : (
                        <span
                          className={
                            "carbon-bar-fill" +
                            (item.periodStatus === "OPEN" ? " carbon-bar-open" : "")
                          }
                          style={{ height: value === 0 ? "2px" : (value / maximum) * 100 + "%" }}
                        />
                      )}
                    </div>
                    <span>
                      {monthLabel(item.month)}
                      {item.periodStatus === "OPEN" && <small> · Ay devam ediyor</small>}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {!readings.some((r) => r.quantity !== null) && (
          <p className="carbon-muted" role="status">
            Bu kaynak için kayıtlı tüketim bulunmuyor.
          </p>
        )}
      </figure>
      {readings.some((r) => r.quantity === null) && (
        <p className="carbon-muted">
          Kesikli çizgi, kaydın eksik olduğunu veya bu kaynağın hanede kullanılmadığını gösterir.
        </p>
      )}
      <div className="carbon-table-scroll" tabIndex={0} aria-label="Geçmiş tüketim tablosu">
        <table className="carbon-report-table carbon-consumption-table">
          <caption>Geçmiş ayların tüketim verileri (hane toplamı)</caption>
          <thead>
            <tr>
              <th scope="col">Ay</th>
              {resourceTypes.map((r) => (
                <th key={r} scope="col">
                  {resourceNames[r]} ({units[r]})
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.month}>
                <th scope="row">
                  {monthLabel(item.month)}
                  {item.periodStatus === "OPEN" && <small> · Ay devam ediyor</small>}
                </th>
                {resourceTypes.map((r) => (
                  <td key={r}>{reading(item, r).label}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
