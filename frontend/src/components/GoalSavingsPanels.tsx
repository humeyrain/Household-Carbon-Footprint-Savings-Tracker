import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { getGoal, getSavings, saveGoal } from "../services/goalSavingsApi";
import type { GoalReport, SavingsItem } from "../services/goalSavingsApi";
import { useReportQuery } from "../hooks/useReportQuery";
import { baselineLabels, displayUnit, formatDecimal, limitationLabels, resourceNames } from "../utils/reportFormat";
import { goalStatusLabels, parseGoalTarget, reductionLabel } from "../utils/goalSavingsFormat";

function GoalEditor({ initial }: { initial:GoalReport }) {
  const [data,setData]=useState(initial);
  const [target,setTarget]=useState(initial.targetKgCo2e ?? "");
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const canEdit=data.periodStatus==="OPEN" && data.consumptionCompleteness!=="MISSING_CONTEXT";
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || !canEdit) return;
    setNotice(""); setError("");
    const value=parseGoalTarget(target);
    if (value===null) {setError("Sıfırdan büyük, en fazla 17 tam ve 3 ondalık basamaklı bir hedef girin.");return;}
    setSaving(true);
    try {
      const updated=await saveGoal(data.month,value);
      setData(updated);setTarget(updated.targetKgCo2e ?? "");setNotice("Aylık karbon hedefi kaydedildi.");
    } catch(cause) {
      setError(cause instanceof Error?cause.message:"Hedef kaydedilemedi.");
    } finally {setSaving(false);}
  }
  return <section className="carbon-card">
    <div className="carbon-card-heading"><h3>Aylık karbon hedefi</h3><span className="carbon-pill">{goalStatusLabels[data.status]}</span></div>
    <div className="carbon-kpi-grid">
      <article className="carbon-comparison-value"><span>Hedef emisyon üst sınırı</span><strong>{formatDecimal(data.targetKgCo2e)} kg CO₂e</strong></article>
      <article className="carbon-comparison-value"><span>Mevcut tahmini emisyon</span><strong>{formatDecimal(data.currentEstimatedEmissions)} kg CO₂e</strong></article>
    </div>
    {Number(data.targetKgCo2e) > 0 && data.currentEstimatedEmissions !== null && (() => {
      const ratio = Number(data.currentEstimatedEmissions) / Number(data.targetKgCo2e);
      const difference = Math.abs(Number(data.targetKgCo2e) - Number(data.currentEstimatedEmissions)).toFixed(3);
      return <>
        <div className="carbon-progress" data-over={ratio > 1} role="progressbar" aria-label="Hedefin kullanılan kısmı"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(ratio * 100))}>
          <span style={{ width: Math.min(100, ratio * 100) + "%" }} />
        </div>
        <p className="carbon-muted">Hedefin %{Math.round(ratio * 100)} kadarı kullanıldı · {formatDecimal(difference)} kg CO₂e {ratio > 1 ? "aşıldı" : "kaldı"}</p>
      </>;
    })()}
    <p className="carbon-muted">Tahmini emisyon, tüketim kayıtlarının katsayılarına bağlıdır. <Link to={"/reports?month="+encodeURIComponent(data.month)}>Katsayıları ve kaynakları raporda incele</Link>.</p>
    {data.periodStatus==="CLOSED" && <p className="carbon-muted">Geçmiş ayların hedefi oluşturulamaz ve değiştirilemez.</p>}
    {data.periodStatus==="OPEN" && <p className="carbon-muted">Ay henüz kapanmadı. Hedef sonucu, ay kapandığında ve gerekli tüketimler eksiksiz olduğunda kesinleşir.</p>}
    {data.consumptionCompleteness==="MISSING_CONTEXT" && <><p className="carbon-warning">Bu ay için hane profili bulunamadı.</p>
      <Link className="carbon-link" to={"/household?month="+encodeURIComponent(data.month)}>Aylık hane profilini oluştur</Link></>}
    {data.consumptionCompleteness==="INCOMPLETE" && <><p className="carbon-warning">Tüketim kayıtları eksik; eksik değerler sıfır kabul edilmez.</p>
      <Link to={"/consumption?month="+encodeURIComponent(data.month)}>Tüketim kayıtlarını tamamla</Link></>}
    {canEdit && <form className="carbon-form" onSubmit={submit}>
      <fieldset disabled={saving}>
        <label>Hedef (kg CO₂e / ay)<input type="text" inputMode="decimal" value={target} onChange={e=>{setTarget(e.target.value);setNotice("");setError("");}} required placeholder="Örn. 450"/></label>
        <p className="carbon-muted">Hanenizin toplam aylık emisyonu için kendi üst sınırınızı belirleyin.</p>
        <button className="carbon-primary" type="submit">{saving?"Kaydediliyor...":"Hedefi kaydet"}</button>
      </fieldset>
      {error && <p role="alert" className="carbon-error">{error}</p>}
      {notice && <p role="status" className="carbon-notice">{notice}</p>}
    </form>}
  </section>;
}
export function GoalPanel({month}:{month:string}) {
  const loader=useCallback(()=>getGoal(month),[month]);
  const {result,retry}=useReportQuery(loader);
  if(result.status==="loading") return <section className="carbon-card" role="status">Hedef bilgileri yükleniyor...</section>;
  if(result.status==="error") return <section className="carbon-card"><p role="alert" className="carbon-error">{result.message}</p><button className="carbon-secondary" onClick={retry}>Tekrar dene</button></section>;
  return <GoalEditor key={month} initial={result.data}/>;
}

const savingsStatuses:Record<SavingsItem["status"],string>={
  AVAILABLE:"Karşılaştırma mevcut",MISSING_CONTEXT:"Hane profili eksik",NOT_APPLICABLE:"Uygulanamaz",
  MISSING_RESOURCE:"Tüketim kaydı eksik",OPEN_PERIOD:"Ay henüz kapanmadı",NO_HISTORY:"Geçmiş veri yok",
  NO_COMPARABLE_HISTORY:"Karşılaştırılabilir geçmiş veri yok",
};
const savingsLimitations:Record<string,string>={
  ...limitationLabels,
  HOUSEHOLD_TOTAL_NOT_COMPARABLE:"Hane toplamlarının karşılaştırılması için koşullar uygun değil.",
  EMISSION_FACTOR_VERSION_CHANGED:"Emisyon katsayılarının sürümü değişmiş; fark yalnızca tüketim değişimini temsil etmez.",
  COMPLETE_COMPARABLE_COMMON_BASELINE_REQUIRED:"Toplam emisyon farkı için tüm geçerli kaynakların ortak ve karşılaştırılabilir referansa sahip olması gerekir.",
};
function Limitations({codes}:{codes:string[]}) {
  return codes.length>0?<ul className="carbon-limitations">{codes.map(c=><li key={c}>{savingsLimitations[c]??c}</li>)}</ul>:null;
}
function SavingsCard({item}:{item:SavingsItem}) {
  const unit=displayUnit(item.unit);
  const comparisonUnit=unit+(item.comparisonMetric==="PER_PERSON"?" / kişi":" / hane");
  return <article className="carbon-card">
    <div className="carbon-card-heading"><h4>{resourceNames[item.resourceType]}</h4><span className="carbon-pill">{savingsStatuses[item.status]}</span></div>
    {item.baselineType && <>
      <p className="carbon-muted">{baselineLabels[item.baselineType]??item.baselineType}: {item.baselineMonths.join(", ")}</p>
      <dl className="carbon-metrics">
        <div><dt>Referans tüketim</dt><dd>{formatDecimal(item.referenceValue,3)} {comparisonUnit}</dd></div>
        <div><dt>Seçili ay tüketimi</dt><dd>{formatDecimal(item.currentValue,3)} {comparisonUnit}</dd></div>
        <div><dt>Gözlenen tüketim farkı</dt><dd>{reductionLabel(item.observedReduction,comparisonUnit,3)}</dd></div>
        <div><dt>Hane toplam tüketim farkı</dt><dd>{reductionLabel(item.householdObservedReduction,unit,3)}</dd></div>
        <div><dt>Tahmini emisyon farkı</dt><dd>{reductionLabel(item.estimatedEmissionReduction,"kg CO₂e")}</dd></div>
      </dl>
      {!!item.factorVersions.length && <p className="carbon-muted">Katsayı sürümleri: {item.factorVersions.join(", ")}</p>}
    </>}
    <Limitations codes={item.limitations}/>
  </article>;
}
export function SavingsPanel({month}:{month:string}) {
  const loader=useCallback(()=>getSavings(month),[month]);
  const {result,retry}=useReportQuery(loader);
  if(result.status==="loading") return <section className="carbon-card" role="status">Tasarruf bilgileri yükleniyor...</section>;
  if(result.status==="error") return <section className="carbon-card"><p role="alert" className="carbon-error">{result.message}</p><button className="carbon-secondary" onClick={retry}>Tekrar dene</button></section>;
  const data=result.data;
  return <>
    <section className="carbon-card">
      <h3>Gözlenen tüketim ve emisyon farkı</h3>
      {data.resources.some(r=>r.factorVersions.some(v=>v.startsWith("TEST_ONLY_"))) && <p className="carbon-warning">Test amaçlı emisyon katsayıları kullanılıyor. Bu sonuç gerçek emisyon raporu değildir.</p>}
      <article className="carbon-comparison-value"><span>Ortak referansa göre toplam tahmini emisyon farkı</span><strong>{reductionLabel(data.combinedEstimatedEmissionReduction,"kg CO₂e")}</strong></article>
      {!!data.combinedBaselineMonths.length && <p>Ortak referans: {data.combinedBaselineMonths.join(", ")}</p>}
      <Limitations codes={data.limitations}/>
      <p className="carbon-muted">{data.explanation} Azalış gözlenmesi, önerilerin bu azalışa neden olduğunu kanıtlamaz.</p>
    </section>
    <div className="carbon-resource-grid">{data.resources.map(item=><SavingsCard key={item.resourceType} item={item}/>)}</div>
    <Link className="carbon-link" to={"/comparison?month="+encodeURIComponent(month)}>Dönem karşılaştırmalarını incele</Link>
  </>;
}
