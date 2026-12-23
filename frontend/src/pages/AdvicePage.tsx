import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getForecastAdvice, getHistoricalAdvice } from "../services/weatherAdviceApi";
import type { Decision, Recommendation } from "../services/weatherAdviceApi";
import { useReportQuery } from "../hooks/useReportQuery";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import { baselineLabels, limitationLabels, resourceNames, percentage } from "../utils/reportFormat";
import { availabilityLabels, metric, localTimestamp, useClock, validUntil } from "../utils/weatherFormat";
import "./Reports.css";

const groupNames = {GENERAL:"Genel öneri", HISTORICAL:"Geçmiş tüketim analizi", FORECAST:"Tahmine dayalı öneri"};
const priorities: Record<number,string> = {1:"Yüksek",2:"Orta",3:"Normal"};
function RecommendationCard({ item }: { item: Recommendation }) {
  return <article className="carbon-card">
    <div className="carbon-card-heading"><h4>{item.title}</h4><span className="carbon-pill">{priorities[item.priority] ?? item.priority}</span></div>
    <p className="carbon-muted">{groupNames[item.recommendationGroup]} · {item.relevantPeriod}</p>
    <p>{item.description}</p><p><strong>Neden?</strong> {item.reason}</p>
    {item.validUntil && <p>Geçerlilik sonu: {localTimestamp(item.validUntil)}</p>}
    <details className="carbon-details"><summary>Karar kuralı ve referans</summary><p>Kural: {item.triggeringRuleIds.join(", ")} · {item.ruleSetVersion}</p><p>Referans kodu: {item.sourceReference}</p></details>
  </article>;
}
function DecisionList({ decisions }: { decisions: Decision[] }) {
  return <details className="carbon-card carbon-details"><summary>Karar mekanizmasının değerlendirmeleri ({decisions.length})</summary>
    {decisions.map((d,i)=><article className="carbon-comparison-value" key={d.ruleId+":"+i}>
      <strong>{d.resourceType ? resourceNames[d.resourceType] : "Hava durumu"} · {d.ruleId}</strong>
      <p>{d.explanation ?? "Geçerli değerlendirme verisi yok."}</p>
      {d.baselineType && <p>Referans: {baselineLabels[d.baselineType] ?? d.baselineType} ({d.baselineMonths?.join(", ")})</p>}
      {d.percentageChange !== undefined && <p>Tüketim farkı: {percentage(d.percentageChange)}</p>}
      {d.relevantWeatherIndicators && <p>Aylık HDD: {metric(d.relevantWeatherIndicators.currentMonthlyHdd)} / {metric(d.relevantWeatherIndicators.referenceMonthlyHdd)}</p>}
      {d.householdContextLimitations?.length ? <ul className="carbon-limitations">{d.householdContextLimitations.map(code=><li key={code}>{limitationLabels[code] ?? code}</li>)}</ul> : null}
    </article>)}
  </details>;
}
function HistoricalSection({ month }: { month: string }) {
  const [refresh, setRefresh] = useState(false);
  const loader = useCallback(()=>getHistoricalAdvice(month,refresh),[month,refresh]);
  const {result,retry} = useReportQuery(loader);
  // Remount is controlled by the parent when the selected month changes.
  return <>
    <section className="carbon-card"><h3>Aylık kişiselleştirilmiş öneriler</h3>
      <p>Öneriler, hane özellikleri, tüketim geçmişi ve mevcut meteorolojik verilerden üretilir. Hava durumunun tüketim farkına kesin olarak neden olduğu varsayılmaz.</p>
      {month < currentErzurumMonth() && <button disabled={result.status==="loading"} className="carbon-secondary" onClick={()=>{setRefresh(true);retry();}}>Referans ayların hava verilerini getir ve değerlendir</button>}
      {result.status==="loading" && <p role="status">Öneriler değerlendiriliyor. Hava verileri alınırken işlem uzayabilir...</p>}
      {result.status==="error" && <><p role="alert" className="carbon-error">{result.message}</p><button className="carbon-secondary" onClick={retry}>Tekrar dene</button></>}
      {result.status==="ready" && <p>Kural sürümü: {result.data.ruleSetVersion} · {result.data.recommendations.length} öneri</p>}
    </section>
    {result.status==="ready" && <>
      {!result.data.recommendations.length && <p className="carbon-notice">Bu dönem için gösterilecek öneri yok. Tüketim ve hane kayıtlarını kontrol edin.</p>}
      <div className="carbon-resource-grid">{result.data.recommendations.map(item=><RecommendationCard key={item.recommendationGroup+":"+item.recommendationId} item={item}/>)}</div>
      <DecisionList decisions={result.data.decisions}/>
    </>}
  </>;
}
export function ForecastAdvicePanel() {
  const {result,retry} = useReportQuery(getForecastAdvice);
  const now = useClock();
  const valid = result.status==="ready" && ["AVAILABLE","PARTIAL"].includes(result.data.availability);
  const items = valid && result.status==="ready" ? result.data.recommendations.filter(item=>validUntil(item.validUntil,now)) : [];
  const decisions = valid && result.status==="ready" ? result.data.decisions.filter(d=>validUntil(d.validUntil,now)) : [];
  return <section className="carbon-card">
    <h3>Kısa süreli hava tahminine göre öneriler</h3>
    {result.status==="loading" && <p role="status">Tahmine göre öneriler hazırlanıyor...</p>}
    {result.status==="error" && <p role="alert" className="carbon-error">{result.message}</p>}
    {result.status==="ready" && <>
      <p>{availabilityLabels[result.data.availability]} · Kural sürümü: {result.data.ruleSetVersion}</p>
      {!items.length && <p>Güncel ve geçerli bir tahmin önerisi bulunmuyor. Süresi dolan öneriler gösterilmez.</p>}
      <div className="carbon-resource-grid">{items.map(item=><RecommendationCard key={item.recommendationId} item={item}/>)}</div>
      {!!decisions.length && <DecisionList decisions={decisions}/>}
    </>}
    <button disabled={result.status==="loading"} className="carbon-secondary" onClick={retry}>Tahmin önerilerini yenile</button>
  </section>;
}
export function AdvicePage() {
  const current=currentErzurumMonth();
  const [params]=useSearchParams();
  const requested=params.get("month");
  const [month,setMonth]=useState(requested && isAllowedMonth(requested,current) ? requested : current);
  const [showForecast,setShowForecast]=useState(false);
  return <section className="carbon-page carbon-reports">
    <h2>Tasarruf Önerileri</h2>
    <p className="carbon-muted">Erzurum'a ve hanenize göre açıklanabilir, kural tabanlı öneriler.</p>
    <section className="carbon-card"><label className="carbon-month">Ay seçin<input type="month" max={current} value={month} onChange={e=>setMonth(e.target.value)}/></label></section>
    {isAllowedMonth(month,current) ? <HistoricalSection key={month} month={month}/> : <p role="alert">Geçerli bir ay seçin.</p>}
    {showForecast ? <ForecastAdvicePanel/> : <section className="carbon-card"><h3>Güncel tahmine göre öneriler</h3><button className="carbon-primary" onClick={()=>setShowForecast(true)}>Tahmin önerilerini getir</button></section>}
    <p className="carbon-muted">Öneriler olası tasarruf fırsatlarını gösterir; belirli bir tasarruf miktarı veya sonuç garanti etmez.</p>
    <Link className="carbon-link" to="/weather">Erzurum hava verilerini incele</Link>
  </section>;
}
