import { formatQuantity } from "../utils/reportFormat";
import { factorText } from "../utils/factorText";
import { useCallback } from "react";
import { Link } from "react-router-dom";
import { getMonthlyReport } from "../services/reportApi";
import { useReportQuery } from "../hooks/useReportQuery";
import { MonthBanner } from "./MonthBanner";
import type { HistoricalItem } from "../services/reportApi";
import { MonthChange } from "./MonthChange";
import { ResourceIcon } from "./ResourceIcon";
import { displayUnit, formatDecimal, resourceNames } from "../utils/reportFormat";

const statusLabels = {
  MISSING_CONTEXT: "Hane profili yok",
  INCOMPLETE: "Eksik kayıt",
};

export function MonthlyReportPanel({
  month,
  history,
  showFactors = true,
}: {
  month: string;
  history?: HistoricalItem[];
  showFactors?: boolean;
}) {
  const loader = useCallback(() => getMonthlyReport(month), [month]);
  const { result, retry } = useReportQuery(loader);
  if (result.status === "loading")
    return (
      <p className="carbon-card" role="status">
        Aylık rapor yükleniyor...
      </p>
    );
  if (result.status === "error")
    return (
      <section className="carbon-card">
        <p role="alert" className="carbon-error">
          {result.message}
        </p>
        <button className="carbon-secondary" onClick={retry}>
          Raporu tekrar yükle
        </button>
      </section>
    );

  const data = result.data;
  const status = data.completeness.status;
  const complete = status === "COMPLETE";
  const noContext = data.completeness.status === "MISSING_CONTEXT";
  const testFactors = data.resources.some((resource) =>
    resource.emissionFactor?.version.startsWith("TEST_ONLY_"),
  );

  return (
    <>
      {!showFactors && (
        <MonthBanner month={month} total={complete ? data.totalEstimatedEmissions : null} />
      )}
      <div className="carbon-report-section">
        <div className="carbon-card-heading">
          <h3>Aylık emisyon özeti</h3>
          {!complete && <span className="carbon-pill">{statusLabels[status]}</span>}
        </div>
        {data.periodStatus === "OPEN" && (
          <p className="carbon-muted">Ay sonuna kadar sonuçlar değişebilir.</p>
        )}
        {testFactors && (
          <p role="note" className="carbon-warning">
            Bu hesaplamada test amaçlı emisyon katsayısı kullanılıyor. Sonuç gerçek emisyon raporu
            olarak kullanılamaz.
          </p>
        )}
        <div className="carbon-kpi-grid">
          <article className="carbon-card carbon-kpi carbon-kpi-total">
            <span>Toplam tahmini emisyon</span>
            <strong>{formatDecimal(complete ? data.totalEstimatedEmissions : null)}</strong>
            <small>kg CO₂e</small>
            {complete && history && <MonthChange month={month} items={history} />}
          </article>
          <article className="carbon-card carbon-kpi">
            <span>Kişi başı tahmini emisyon</span>
            <strong>{formatDecimal(complete ? data.perPersonEstimatedEmissions : null)}</strong>
            <small>kg CO₂e / kişi</small>
          </article>
          <article className="carbon-card carbon-kpi">
            <span>Hane kişi sayısı</span>
            <strong>{data.members ?? "—"}</strong>
            <small>Seçilen ay</small>
          </article>
        </div>
        {noContext ? (
          <section className="carbon-card">
            <p>Seçilen ay için hane bilgileri henüz oluşturulmadı.</p>
            <Link className="carbon-link" to={"/household?month=" + encodeURIComponent(month)}>
              Hane profilini tamamla
            </Link>
          </section>
        ) : (
          !complete && (
            <section className="carbon-card">
              <p>
                Eksik kaynaklar:{" "}
                {data.completeness.missingResources
                  ?.map((type) => resourceNames[type])
                  .join(", ") || "Belirlenemedi"}
                .
              </p>
              <p>
                Mevcut kayıtların ara toplamı:{" "}
                <strong>{formatDecimal(data.availableSubtotalEstimatedEmissions)} kg CO₂e</strong>
              </p>
              <p className="carbon-muted">
                Ara toplam tam aylık emisyon değildir. Eksik tüketim sıfır kabul edilmez.
              </p>
              <Link className="carbon-link" to={"/consumption?month=" + encodeURIComponent(month)}>
                Tüketim kayıtlarına git
              </Link>
            </section>
          )
        )}
        <div className="carbon-resource-grid">
          {data.resources.map((resource) => (
            <article
              key={resource.resourceType}
              className="carbon-card"
              data-resource={resource.resourceType}
            >
              <div className="carbon-card-heading">
                <h3>
                  <ResourceIcon type={resource.resourceType} />
                  {resourceNames[resource.resourceType]}
                </h3>
                {resource.status !== "RECORDED" && (
                  <span className="carbon-pill">
                    {resource.status === "NOT_APPLICABLE" ? "Uygulanamaz" : "Eksik"}
                  </span>
                )}
              </div>
              <dl className="carbon-metrics">
                <div>
                  <dt>Tüketim</dt>
                  <dd>
                    {formatQuantity(resource.quantity)} {displayUnit(resource.unit)}
                  </dd>
                </div>
                <div>
                  <dt>Tahmini emisyon</dt>
                  <dd>{formatDecimal(resource.estimatedEmissions)} kg CO₂e</dd>
                </div>
              </dl>
              {resource.status === "NOT_APPLICABLE" && (
                <p className="carbon-muted">Doğal gaz kullanılmıyor; tüketim kaydı oluşturulmaz.</p>
              )}
              {showFactors && resource.emissionFactor && (
                <details className="carbon-details">
                  <summary>Emisyon katsayısı ve kaynağı</summary>
                  <p>
                    Katsayı:{" "}
                    {resource.emissionFactor.value
                      .replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1")
                      .replace(".", ",")}{" "}
                    kg CO₂e/{displayUnit(resource.unit)}
                  </p>
                  <p>Sürüm: {resource.emissionFactor.version}</p>
                  <p>Kaynak: {factorText(resource.emissionFactor.sourceName)}</p>
                  {/^https?:\/\//i.test(resource.emissionFactor.sourceUrl) && (
                    <p>
                      <a href={resource.emissionFactor.sourceUrl} target="_blank" rel="noreferrer">
                        Kaynağa git
                      </a>
                    </p>
                  )}
                  <p>Coğrafi kapsam: {factorText(resource.emissionFactor.geographicalScope)}</p>
                  <p>{factorText(resource.emissionFactor.limitations)}</p>
                </details>
              )}
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
