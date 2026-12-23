import { useState } from "react";
import { Link } from "react-router-dom";
import { MonthlyReportPanel } from "../components/MonthlyReportPanel";
import { HistoryPanel } from "../components/HistoryPanel";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import { MonthBanner } from "../components/MonthBanner";
import "./Reports.css";

export function DashboardPage() {
  const current = currentErzurumMonth();
  const [month, setMonth] = useState(current);
  const valid = isAllowedMonth(month, current);
  return <section className="carbon-page carbon-reports">
    <div className="carbon-report-title"><div><h2>Dashboard</h2><p className="carbon-muted">Hane karbon ayak izi genel görünümü</p></div>
      <label className="carbon-month">Ay seçin<input type="month" max={current} value={month} onChange={e => setMonth(e.target.value)} /></label>
    </div>
    {!valid ? <p role="alert" className="carbon-error">Geçerli bir ay seçin.</p> : <>
      <MonthBanner key={"banner-" + month} month={month} />
      <MonthlyReportPanel key={month} month={month} showFactors={false} />
      <HistoryPanel key={"history-" + month} month={month} months={6} />
      <div className="carbon-actions">
        <Link className="carbon-link" to={"/consumption?month=" + encodeURIComponent(month)}>Tüketimleri düzenle</Link>
        <Link className="carbon-secondary" to={"/reports?month=" + encodeURIComponent(month)}>Ayrıntılı raporları aç</Link>
        <Link className="carbon-secondary" to={"/comparison?month=" + encodeURIComponent(month)}>Karşılaştırmaları aç</Link>
      </div>
    </>}
  </section>;
}
