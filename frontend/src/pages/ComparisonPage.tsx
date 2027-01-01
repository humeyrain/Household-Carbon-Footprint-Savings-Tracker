import { useMonthQuery } from "../hooks/useMonthQuery";
import { useCallback, useState } from "react";
import { getMonthlyWeather } from "../services/weatherAdviceApi";
import { Link } from "react-router-dom";
import { getComparisonReport } from "../services/reportApi";
import type { ComparisonDetail, ComparisonReport } from "../services/reportApi";
import type { ResourceType } from "../services/consumptionApi";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import {
  baselineLabels,
  displayUnit,
  formatQuantity,
  hddHelp,
  formatDecimal,
  limitationLabels,
  percentage,
  resourceNames,
} from "../utils/reportFormat";
import { useReportQuery } from "../hooks/useReportQuery";
import "./Reports.css";

const statusText: Record<ComparisonReport["status"], string> = {
  AVAILABLE: "Karşılaştırma mevcut",
  MISSING_CONTEXT: "Aylık hane profili bulunamadı",
  NOT_APPLICABLE: "Bu kaynak haneye uygulanmıyor",
  MISSING_RESOURCE: "Tüketim kaydı eksik",
  OPEN_PERIOD: "Ay henüz kapanmadı",
  NO_HISTORY: "Geçerli geçmiş veri bulunamadı",
  NO_COMPARABLE_HISTORY: "Karşılaştırılabilir geçmiş veri bulunamadı",
};

function Limitations({ codes }: { codes: string[] }) {
  return codes.length ? (
    <ul className="carbon-limitations">
      {codes.map((code) => (
        <li key={code}>{limitationLabels[code] ?? code}</li>
      ))}
    </ul>
  ) : null;
}
function Detail({ item, primary }: { item: ComparisonDetail; primary: boolean }) {
  const unit = displayUnit(item.unit) + (item.metric === "PER_PERSON" ? " / kişi" : " / hane");
  return (
    <article className="carbon-card">
      <div className="carbon-card-heading">
        <h3>{baselineLabels[item.baselineType] ?? item.baselineType}</h3>
        {(primary || !item.comparable) && (
          <span className="carbon-pill">
            {primary ? "Ana karşılaştırma" : ""}
            {!item.comparable && (primary ? " · Koşullar farklı" : "Koşullar farklı")}
          </span>
        )}
      </div>
      <p className="carbon-muted">Referans aylar: {item.baselineMonths.join(", ")}</p>
      <div className="carbon-kpi-grid">
        <article className="carbon-comparison-value">
          <span>Seçilen ay</span>
          <strong>
            {formatDecimal(item.currentValue)} {unit}
          </strong>
        </article>
        <article className="carbon-comparison-value">
          <span>Referans</span>
          <strong>
            {formatDecimal(item.referenceValue)} {unit}
          </strong>
        </article>
        <article className="carbon-comparison-value">
          <span>Yüzde değişim</span>
          <strong>{percentage(item.percentageChange)}</strong>
        </article>
      </div>
      <dl className="carbon-metrics">
        <div>
          <dt>Tüketim farkı</dt>
          <dd>
            {formatDecimal(item.absoluteChange)} {unit}
          </dd>
        </div>
        <div>
          <dt>Seçilen ayın günlük ortalaması</dt>
          <dd>
            {formatDecimal(item.currentDailyValue)} {unit}/gün
          </dd>
        </div>
        <div>
          <dt>Referansın günlük ortalaması</dt>
          <dd>
            {formatDecimal(item.referenceDailyValue)} {unit}/gün
          </dd>
        </div>
        <div>
          <dt>Günlük yüzde fark</dt>
          <dd>{percentage(item.dailyPercentageChange)}</dd>
        </div>
        <div>
          <dt>HDD ({item.hddMetric === "DAILY_NORMALIZED" ? "günlük ortalama" : "aylık"})</dt>
          <dd>
            {formatDecimal(item.currentHdd)} / {formatDecimal(item.referenceHdd)}
          </dd>
        </div>
        <div>
          <dt>HDD değişimi</dt>
          <dd>{percentage(item.hddChangePercent)}</dd>
        </div>
      </dl>
      <Limitations codes={item.limitations} />
    </article>
  );
}
function ComparisonResult({ month, resource }: { month: string; resource: ResourceType }) {
  const [fetching, setFetching] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const loader = useCallback(() => getComparisonReport(month, resource), [month, resource]);
  const { result, retry } = useReportQuery(loader);
  if (result.status === "loading") return <p role="status">Karşılaştırma yükleniyor...</p>;
  if (result.status === "error")
    return (
      <section className="carbon-card">
        <p role="alert" className="carbon-error">
          {result.message}
        </p>
        <button className="carbon-secondary" onClick={retry}>
          Tekrar yükle
        </button>
      </section>
    );
  const data = result.data;
  const missing = [data.primaryComparison, ...data.additionalComparisons].filter(
    (item): item is ComparisonDetail => !!item && item.limitations.includes("WEATHER_UNAVAILABLE"),
  );
  async function refreshWeather() {
    if (fetching) return;
    setFetching(true);
    const periods = [...new Set([month, ...missing.flatMap((item) => item.baselineMonths)])];
    for (let i = 0; i < periods.length; i += 3) {
      await Promise.allSettled(periods.slice(i, i + 3).map((m) => getMonthlyWeather(m)));
    }
    setAttempted(true);
    setFetching(false);
    retry();
  }
  return (
    <>
      <section className="carbon-card">
        <h3>{statusText[data.status] ?? data.status}</h3>
        <p>
          Seçilen aydaki tüketim: {formatQuantity(data.currentQuantity)} {displayUnit(data.unit)}
        </p>
        {(data.primaryComparison || data.additionalComparisons.length > 0) && (
          <details className="carbon-details">
            <summary>HDD ve günlük değerler ne anlama gelir?</summary>
            <p>{hddHelp} İlk değer seçilen aya, ikincisi karşılaştırma dönemine aittir.</p>
            <p>
              Aylar farklı uzunluktaysa günlük ortalamaları karşılaştırın. Tüketimdeki değişimin
              nedeni yalnızca bu verilerle belirlenemez.
            </p>
          </details>
        )}
        {data.status !== "AVAILABLE" && <Limitations codes={data.limitations} />}
        {(data.status === "MISSING_RESOURCE" || data.status === "MISSING_CONTEXT") && (
          <Link className="carbon-link" to={"/consumption?month=" + encodeURIComponent(month)}>
            Tüketimi kontrol et
          </Link>
        )}
        {missing.length > 0 && month < currentErzurumMonth() && (
          <>
            <button
              type="button"
              className="carbon-secondary"
              disabled={fetching}
              onClick={refreshWeather}
            >
              {fetching ? "Hava verileri alınıyor…" : "HDD için hava verilerini getir"}
            </button>
            {attempted && !fetching && (
              <p role="status">
                Bazı dönemlerin hava verileri hâlâ eksik veya karşılaştırmaya uygun değil. Tüketim
                sonuçları geçerlidir.
              </p>
            )}
          </>
        )}
      </section>
      {data.primaryComparison && <Detail item={data.primaryComparison} primary />}
      {data.additionalComparisons.map((item, i) => (
        <Detail key={item.baselineType + ":" + i} item={item} primary={false} />
      ))}
    </>
  );
}
export function ComparisonPage() {
  const now = currentErzurumMonth();
  const [month, setMonth] = useMonthQuery(now);
  const [resource, setResource] = useState<ResourceType>("ELECTRICITY");
  return (
    <section className="carbon-page carbon-reports">
      <h2>Tüketim Karşılaştırmaları</h2>
      <p className="carbon-muted">
        Geçerli geçmiş dönemleri ve hane koşullarını dikkate alan karşılaştırmalar.
      </p>
      <section className="carbon-card carbon-fields">
        <label className="carbon-month">
          Ay seçin
          <input type="month" max={now} value={month} onChange={(e) => setMonth(e.target.value)} />
        </label>
        <label className="carbon-month">
          Kaynak
          <select value={resource} onChange={(e) => setResource(e.target.value as ResourceType)}>
            {Object.entries(resourceNames).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </section>
      {isAllowedMonth(month, now) ? (
        <ComparisonResult key={month + ":" + resource} month={month} resource={resource} />
      ) : (
        <p role="alert" className="carbon-error">
          Geçerli bir ay seçin.
        </p>
      )}
    </section>
  );
}
