import { useMonthQuery } from "../hooks/useMonthQuery";
import { useState } from "react";
import { MonthlyReportPanel } from "../components/MonthlyReportPanel";
import { HistoryPanel } from "../components/HistoryPanel";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import "./Reports.css";

export function ReportsPage() {
  const current = currentErzurumMonth();
  const [month, setMonth] = useMonthQuery(current);
  const [months, setMonths] = useState<6 | 12>(6);
  return (
    <section className="carbon-page carbon-reports">
      <h2>Karbon Raporları</h2>
      <p className="carbon-muted">
        Hane emisyonlarını seçilen ay ve geçmiş dönemler için inceleyin.
      </p>
      <section className="carbon-card carbon-fields">
        <label className="carbon-month">
          Rapor ayı
          <input
            type="month"
            max={current}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>
        <label className="carbon-month">
          Geçmiş dönem
          <select value={months} onChange={(e) => setMonths(e.target.value === "12" ? 12 : 6)}>
            <option value={6}>6 ay</option>
            <option value={12}>12 ay</option>
          </select>
        </label>
      </section>
      {isAllowedMonth(month, current) ? (
        <>
          <HistoryPanel key={month + ":" + months} month={month} months={months} showConsumption>
            {(items) => <MonthlyReportPanel month={month} history={items} />}
          </HistoryPanel>
        </>
      ) : (
        <p role="alert" className="carbon-error">
          Geçerli bir ay seçin.
        </p>
      )}
      <details className="carbon-card carbon-details">
        <summary>Karbon ayak izi nasıl hesaplanır?</summary>
        <p>
          Her kaynağın tüketimi kendi emisyon katsayısıyla çarpılır. Elektrik, doğal gaz ve şebeke
          suyu için hesaplanan emisyonlar toplanır.
        </p>
        <p>
          Gerekli kayıtlar tamamlandığında toplam emisyon hanedeki kişi sayısına bölünerek kişi başı
          değer bulunur.
        </p>
        <p>Hava koşulları tüketimi yorumlamaya yardımcı olur. Emisyon katsayılarını değiştirmez.</p>
      </details>
    </section>
  );
}
