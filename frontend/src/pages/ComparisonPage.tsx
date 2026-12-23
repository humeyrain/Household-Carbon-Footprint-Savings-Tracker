import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getComparisonReport } from "../services/reportApi";
import type { ComparisonDetail, ComparisonReport } from "../services/reportApi";
import type { ResourceType } from "../services/consumptionApi";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import { baselineLabels, displayUnit, formatDecimal, limitationLabels, percentage, resourceNames } from "../utils/reportFormat";
import { useReportQuery } from "../hooks/useReportQuery";
import "./Reports.css";

const statusText: Record<ComparisonReport["status"], string> = {
  AVAILABLE: "Karşılaştırma mevcut", MISSING_CONTEXT: "Aylık hane profili bulunamadı",
  NOT_APPLICABLE: "Bu kaynak haneye uygulanmıyor", MISSING_RESOURCE: "Tüketim kaydı eksik",
  OPEN_PERIOD: "Ay henüz kapanmadı", NO_HISTORY: "Geçerli geçmiş veri bulunamadı",
  NO_COMPARABLE_HISTORY: "Karşılaştırılabilir geçmiş veri bulunamadı",
};

function Limitations({ codes }: { codes: string[] }) {
  return codes.length ? <ul className="carbon-limitations">{codes.map(code => <li key={code}>{limitationLabels[code] ?? code}</li>)}</ul> : null;
}
function Detail({ item, primary }: { item: ComparisonDetail; primary: boolean }) {
  const unit = displayUnit(item.unit) + (item.metric === "PER_PERSON" ? " / kişi" : " / hane");
  return <article className="carbon-card">
    <div className="carbon-card-heading"><h3>{baselineLabels[item.baselineType] ?? item.baselineType}</h3>
      <span className="carbon-pill">{primary ? "Ana referans" : "Ek referans"} · {item.comparable ? "Karşılaştırılabilir" : "Koşullar farklı"}</span></div>
    <p className="carbon-muted">Referans aylar: {item.baselineMonths.join(", ")}</p>
    <div className="carbon-kpi-grid">
      <article className="carbon-comparison-value"><span>Seçilen ay</span><strong>{formatDecimal(item.currentValue)} {unit}</strong></article>
      <article className="carbon-comparison-value"><span>Referans</span><strong>{formatDecimal(item.referenceValue)} {unit}</strong></article>
      <article className="carbon-comparison-value"><span>Yüzde değişim</span><strong>{percentage(item.percentageChange)}</strong></article>
    </div>
    <dl className="carbon-metrics">
      <div><dt>Mutlak fark</dt><dd>{formatDecimal(item.absoluteChange)} {unit}</dd></div>
      <div><dt>Günlük seçilen dönem</dt><dd>{formatDecimal(item.currentDailyValue)} {unit}/gün</dd></div>
      <div><dt>Günlük referans</dt><dd>{formatDecimal(item.referenceDailyValue)} {unit}/gün</dd></div>
      <div><dt>Günlük yüzde fark</dt><dd>{percentage(item.dailyPercentageChange)}</dd></div>
      <div><dt>HDD ({item.hddMetric === "DAILY_NORMALIZED" ? "günlük normalize" : "aylık"})</dt><dd>{formatDecimal(item.currentHdd)} / {formatDecimal(item.referenceHdd)}</dd></div>
      <div><dt>HDD değişimi</dt><dd>{percentage(item.hddChangePercent)}</dd></div>
    </dl>
    <Limitations codes={item.limitations} />
  </article>;
}
function ComparisonResult({ month, resource }: { month: string; resource: ResourceType }) {
  const loader = useCallback(() => getComparisonReport(month, resource), [month, resource]);
  const { result, retry } = useReportQuery(loader);
  if (result.status === "loading") return <p role="status">Karşılaştırma yükleniyor...</p>;
  if (result.status === "error") return <section className="carbon-card"><p role="alert" className="carbon-error">{result.message}</p>
    <button className="carbon-secondary" onClick={retry}>Tekrar yükle</button></section>;
  const data = result.data;
  return <>
    <section className="carbon-card">
      <h3>{statusText[data.status] ?? data.status}</h3>
      <p>Seçilen aydaki tüketim: {formatDecimal(data.currentQuantity, 3)} {displayUnit(data.unit)}</p>
      {data.status !== "AVAILABLE" && <Limitations codes={data.limitations} />}
      {(data.status === "MISSING_RESOURCE" || data.status === "MISSING_CONTEXT") &&
        <Link className="carbon-link" to={"/consumption?month=" + encodeURIComponent(month)}>Tüketimi kontrol et</Link>}
      <p className="carbon-muted">Karşılaştırma, tüketimdeki değişimi gösterir; hava durumunun veya önerilerin kesin etkisini ispatlamaz.</p>
    </section>
    {data.primaryComparison && <Detail item={data.primaryComparison} primary />}
    {data.additionalComparisons.map((item, i) => <Detail key={item.baselineType + ":" + i} item={item} primary={false} />)}
  </>;
}
export function ComparisonPage() {
  const now = currentErzurumMonth();
  const [params] = useSearchParams();
  const requested = params.get("month");
  const [month, setMonth] = useState(requested && isAllowedMonth(requested, now) ? requested : now);
  const [resource, setResource] = useState<ResourceType>("ELECTRICITY");
  return <section className="carbon-page carbon-reports">
    <h2>Tüketim Karşılaştırmaları</h2>
    <p className="carbon-muted">Geçerli geçmiş dönemleri ve hane koşullarını dikkate alan karşılaştırmalar.</p>
    <section className="carbon-card carbon-fields">
      <label className="carbon-month">Ay seçin<input type="month" max={now} value={month} onChange={e => setMonth(e.target.value)} /></label>
      <label className="carbon-month">Kaynak<select value={resource} onChange={e => setResource(e.target.value as ResourceType)}>
        {Object.entries(resourceNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
    </section>
    {isAllowedMonth(month, now) ? <ComparisonResult key={month + ":" + resource} month={month} resource={resource} />
      : <p role="alert" className="carbon-error">Geçerli bir ay seçin.</p>}
  </section>;
}
