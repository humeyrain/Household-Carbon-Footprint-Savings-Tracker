import { useMonthQuery } from "../hooks/useMonthQuery";
import { currentErzurumMonth, isCalendarMonth } from "../utils/period";
import { GoalPanel, SavingsPanel } from "../components/GoalSavingsPanels";
import "./Reports.css";

export function GoalsPage() {
  const current = currentErzurumMonth();
  const [month, setMonth] = useMonthQuery(current, true);
  return (
    <section className="carbon-page carbon-reports">
      <h2>Hedef Yönetimi</h2>
      <p className="carbon-muted">
        Aylık karbon hedefinizi belirleyin ve geçmiş dönemlere göre gözlenen tüketim farklarını
        takip edin.
      </p>
      <section className="carbon-card">
        <label className="carbon-month">
          Ay seçin
          <input
            type="month"
            min="0001-01"
            max="9999-12"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>
      </section>
      {isCalendarMonth(month) ? (
        <>
          <GoalPanel key={"goal:" + month} month={month} />
          {month <= current ? (
            <SavingsPanel key={"savings:" + month} month={month} />
          ) : (
            <p className="carbon-muted">
              Gelecek ayın tüketim ve tasarruf değerlendirmesi, ilgili döneme ait kayıtlar
              oluştuğunda yapılacaktır.
            </p>
          )}
        </>
      ) : (
        <p role="alert" className="carbon-error">
          Geçerli bir ay seçin.
        </p>
      )}
    </section>
  );
}
