import { useMonthQuery } from "../hooks/useMonthQuery";
import { AppliedButton } from "../components/AppliedButton";
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { getForecastAdvice, getHistoricalAdvice } from "../services/weatherAdviceApi";
import type { Decision, Recommendation } from "../services/weatherAdviceApi";
import { useReportQuery, useForecastQuery } from "../hooks/useReportQuery";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import {
  baselineLabels,
  hddHelp,
  limitationLabels,
  resourceNames,
  percentage,
} from "../utils/reportFormat";
import {
  availabilityLabels,
  metric,
  localTimestamp,
  useClock,
  validUntil,
} from "../utils/weatherFormat";
import "./Reports.css";

const groupNames = {
  GENERAL: "Genel öneri",
  HISTORICAL: "Geçmiş tüketim analizi",
  FORECAST: "Tahmine dayalı öneri",
};
const priorities: Record<number, string> = { 1: "Yüksek", 2: "Orta", 3: "Normal" };
function RecommendationCard({
  item,
  hideReason = false,
}: {
  item: Recommendation;
  hideReason?: boolean;
}) {
  return (
    <article className="carbon-card advice-card">
      <div className="carbon-card-heading">
        <h4>{item.title}</h4>
        <span className="carbon-pill">{priorities[item.priority] ?? item.priority}</span>
      </div>
      <p className="carbon-muted">
        {groupNames[item.recommendationGroup]} · {item.relevantPeriod}
      </p>
      <p>{item.description}</p>
      {!hideReason && (
        <p>
          <strong>Neden?</strong> {item.reason}
        </p>
      )}
      {item.validUntil && <p>Geçerlilik sonu: {localTimestamp(item.validUntil)}</p>}

      <AppliedButton item={item} />
    </article>
  );
}
function DecisionList({
  decisions,
  items,
  forecast = false,
}: {
  decisions: Decision[];
  items: Recommendation[];
  forecast?: boolean;
}) {
  if (!decisions.length && !items.length) return null;
  return (
    <details className="carbon-card carbon-details decision-list">
      <summary>Bu öneriler nasıl seçildi?</summary>
      <p>
        {forecast
          ? "Bu öneriler Erzurum için güncel hava tahminine dayanır."
          : "Hane bilgileriniz, tüketim geçmişiniz ve varsa Erzurum’un hava verileri değerlendirilir. Karşılaştırma yapılamadığında genel öneriler gösterilir."}
      </p>
      {decisions.some((d) => d.relevantWeatherIndicators) && (
        <p className="carbon-muted">{hddHelp}</p>
      )}
      {decisions.map((d, i) => (
        <article className="carbon-comparison-value" key={d.ruleId + ":" + i}>
          <strong>{d.resourceType ? resourceNames[d.resourceType] : "Hava durumu"}</strong>
          <p>{d.explanation ?? "Geçerli değerlendirme verisi yok."}</p>
          {d.baselineType && (
            <p>
              Referans: {baselineLabels[d.baselineType] ?? d.baselineType} (
              {d.baselineMonths?.join(", ")})
            </p>
          )}
          {d.percentageChange != null && <p>Tüketim farkı: {percentage(d.percentageChange)}</p>}
          {d.relevantWeatherIndicators?.currentMonthlyHdd != null &&
            d.relevantWeatherIndicators.referenceMonthlyHdd != null && (
              <p>
                Aylık HDD (seçilen / referans):{" "}
                {metric(d.relevantWeatherIndicators.currentMonthlyHdd)} /{" "}
                {metric(d.relevantWeatherIndicators.referenceMonthlyHdd)}
              </p>
            )}
          {d.householdContextLimitations?.length ? (
            <ul className="carbon-limitations">
              {d.householdContextLimitations.map((code) => (
                <li key={code}>{limitationLabels[code] ?? code}</li>
              ))}
            </ul>
          ) : null}
        </article>
      ))}
    </details>
  );
}
function HistoricalSection({ month }: { month: string }) {
  const [refresh, setRefresh] = useState(false);
  const loader = useCallback(() => getHistoricalAdvice(month, refresh), [month, refresh]);
  const { result, retry } = useReportQuery(loader);
  const missingProfile =
    result.status === "ready" &&
    result.data.recommendations.length > 0 &&
    result.data.recommendations.every((i) => i.reason === "Aylık hane profili eksik.");
  // Remount is controlled by the parent when the selected month changes.
  return (
    <>
      <section className="carbon-card">
        <h3>Aylık öneriler</h3>

        {month < currentErzurumMonth() && (
          <button
            disabled={result.status === "loading"}
            className="carbon-secondary"
            onClick={() => {
              setRefresh(true);
              retry();
            }}
          >
            Referans ayların hava verilerini getir ve değerlendir
          </button>
        )}
        {result.status === "loading" && (
          <p role="status">
            Öneriler değerlendiriliyor. Hava verileri alınırken işlem uzayabilir...
          </p>
        )}
        {result.status === "error" && (
          <>
            <p role="alert" className="carbon-error">
              {result.message}
            </p>
            <button className="carbon-secondary" onClick={retry}>
              Tekrar dene
            </button>
          </>
        )}
        {result.status === "ready" && <p>{result.data.recommendations.length} öneri</p>}
      </section>
      {result.status === "ready" && (
        <>
          {!result.data.recommendations.length && (
            <p className="carbon-notice">
              Bu dönem için gösterilecek öneri yok. Tüketim ve hane kayıtlarını kontrol edin.
            </p>
          )}
          {missingProfile && (
            <p className="carbon-notice">
              Bu ay için hane profili eksik. Genel öneriler gösteriliyor.{" "}
              <Link to={"/household?month=" + month}>Aylık profili tamamla</Link>
            </p>
          )}
          <div className="carbon-resource-grid advice-grid">
            {result.data.recommendations.map((item) => (
              <RecommendationCard
                key={item.recommendationGroup + ":" + item.recommendationId}
                hideReason={missingProfile}
                item={item}
              />
            ))}
          </div>
          <DecisionList decisions={result.data.decisions} items={result.data.recommendations} />
        </>
      )}
    </>
  );
}
export function ForecastAdvicePanel() {
  const { result, retry } = useForecastQuery(getForecastAdvice);
  const now = useClock();
  const valid =
    result.status === "ready" && ["AVAILABLE", "PARTIAL"].includes(result.data.availability);
  const items =
    valid && result.status === "ready"
      ? result.data.recommendations.filter((item) => validUntil(item.validUntil, now))
      : [];
  const decisions =
    valid && result.status === "ready"
      ? result.data.decisions.filter((d) => validUntil(d.validUntil, now))
      : [];
  return (
    <section className="carbon-card">
      <h3>Kısa süreli hava tahminine göre öneriler</h3>
      {result.status === "loading" && <p role="status">Tahmine göre öneriler hazırlanıyor...</p>}
      {result.status === "error" && (
        <p role="alert" className="carbon-error">
          {result.message}
        </p>
      )}
      {result.status === "ready" && (
        <>
          <p>
            {availabilityLabels[result.data.availability]}
            {result.data.source && " · " + result.data.source}
          </p>
          {!valid && <p>Güncel tahmin alınamadı. Bir dakika içinde yeniden deneyeceğiz.</p>}
          {valid && !items.length && (
            <p>
              Güncel ve geçerli bir tahmin önerisi bulunmuyor. Süresi dolan öneriler gösterilmez.
            </p>
          )}
          <div className="carbon-resource-grid advice-grid">
            {items.map((item) => (
              <RecommendationCard key={item.recommendationId} item={item} />
            ))}
          </div>
          <DecisionList decisions={decisions} items={items} forecast />
        </>
      )}
      <button disabled={result.status === "loading"} className="carbon-secondary" onClick={retry}>
        Tahmin önerilerini yenile
      </button>
    </section>
  );
}
export function AdvicePage() {
  const current = currentErzurumMonth();
  const [month, setMonth] = useMonthQuery(current);
  const [showForecast, setShowForecast] = useState(false);
  return (
    <section className="carbon-page carbon-reports">
      <h2>Tasarruf Önerileri</h2>
      <p className="carbon-muted">
        Evinizde tasarruf etmenin yollarını tüketim alışkanlıklarınıza ve Erzurum’un hava
        koşullarına göre keşfedin.
      </p>
      <section className="carbon-card">
        <label className="carbon-month">
          Ay seçin
          <input
            type="month"
            max={current}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>
      </section>
      {isAllowedMonth(month, current) ? (
        <HistoricalSection key={month} month={month} />
      ) : (
        <p role="alert">Geçerli bir ay seçin.</p>
      )}
      {showForecast ? (
        <ForecastAdvicePanel />
      ) : (
        <section className="carbon-card">
          <h3>Güncel tahmine göre öneriler</h3>
          <button className="carbon-primary" onClick={() => setShowForecast(true)}>
            Tahmin önerilerini getir
          </button>
        </section>
      )}
      <p className="carbon-muted">Tasarruf miktarı kullanımınıza göre değişebilir.</p>
      <Link
        className="carbon-link"
        to={isAllowedMonth(month, current) ? "/weather?month=" + month : "/weather"}
      >
        Erzurum hava verilerini incele
      </Link>
    </section>
  );
}
