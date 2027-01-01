import { useMonthQuery } from "../hooks/useMonthQuery";
import { Link } from "react-router-dom";
import { MonthlyReportPanel } from "../components/MonthlyReportPanel";
import { HistoryPanel } from "../components/HistoryPanel";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import "./Reports.css";

export function DashboardPage() {
  const current = currentErzurumMonth();
  const [month, setMonth] = useMonthQuery(current);
  const valid = isAllowedMonth(month, current);
  return (
    <section className="carbon-page carbon-reports">
      <div className="carbon-report-title">
        <h2 className="overview-accessible">Genel Bakış</h2>
        <label className="carbon-month">
          Ay seçin
          <input
            type="month"
            max={current}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>
      </div>
      {!valid ? (
        <p role="alert" className="carbon-error">
          Geçerli bir ay seçin.
        </p>
      ) : (
        <>
          <HistoryPanel key={month} month={month} months={6}>
            {(items) => <MonthlyReportPanel month={month} history={items} showFactors={false} />}
          </HistoryPanel>
          <div className="carbon-actions">
            <Link className="carbon-link" to={"/consumption?month=" + encodeURIComponent(month)}>
              Tüketimleri düzenle
            </Link>
            <Link className="carbon-secondary" to={"/reports?month=" + encodeURIComponent(month)}>
              Ayrıntılı raporları aç
            </Link>
            <Link
              className="carbon-secondary"
              to={"/comparison?month=" + encodeURIComponent(month)}
            >
              Karşılaştırmaları aç
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
