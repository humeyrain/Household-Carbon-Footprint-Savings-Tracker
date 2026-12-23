import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MonthlyReportPanel } from "../components/MonthlyReportPanel";
import { HistoryPanel } from "../components/HistoryPanel";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import "./Reports.css";

export function ReportsPage() {
  const current = currentErzurumMonth();
  const [params] = useSearchParams();
  const requested = params.get("month");
  const [month, setMonth] = useState(requested && isAllowedMonth(requested, current) ? requested : current);
  const [months, setMonths] = useState<6 | 12>(6);
  return <section className="carbon-page carbon-reports">
    <h2>Karbon Raporları</h2>
    <p className="carbon-muted">Hane emisyonlarını seçilen ay ve geçmiş dönemler için inceleyin.</p>
    <section className="carbon-card carbon-fields">
      <label className="carbon-month">Rapor ayı<input type="month" max={current} value={month} onChange={e => setMonth(e.target.value)} /></label>
      <label className="carbon-month">Geçmiş dönem
        <select value={months} onChange={e => setMonths(e.target.value === "12" ? 12 : 6)}>
          <option value={6}>6 ay</option><option value={12}>12 ay</option>
        </select>
      </label>
    </section>
    {isAllowedMonth(month, current) ? <>
      <MonthlyReportPanel key={month} month={month} />
      <HistoryPanel key={month + ":" + months} month={month} months={months} />
    </> : <p role="alert" className="carbon-error">Geçerli bir ay seçin.</p>}
    <section className="carbon-card">
      <h3>Hesaplama yöntemi</h3>
      <p>Kaynak emisyonu = tüketim miktarı × kayda atanmış emisyon katsayısı. Tam aylık toplam ve kişi başı değer backend tarafından hesaplanır; ekranda yeniden hesaplanmaz.</p>
      <p className="carbon-muted">Kapsam elektrik, doğal gaz ve şebeke suyu tedariki ile sınırlı tahmini operasyonel emisyonlardır. Kaynaklara özgü katsayılar ve sınırlamalar yukarıda gösterilir.</p>
    </section>
  </section>;
}
