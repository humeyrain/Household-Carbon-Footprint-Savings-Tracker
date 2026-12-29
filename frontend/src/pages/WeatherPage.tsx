import { useMonthQuery } from "../hooks/useMonthQuery";
import { useState } from "react";
import { Link } from "react-router-dom";
import { currentErzurumMonth, isAllowedMonth } from "../utils/period";
import { ForecastPanel, MonthlyWeatherPanel } from "../components/WeatherPanels";
import "./Reports.css";

export function WeatherPage() {
  const current = currentErzurumMonth();
  const [month, setMonth] = useMonthQuery(current);
  const [forecast, setForecast] = useState(false);
  const valid = isAllowedMonth(month, current);
  return (
    <section className="carbon-page carbon-reports">
      <h2>Erzurum Hava Durumu</h2>
      <p className="carbon-muted">
        Tarihsel hava verileri ve ayrı olarak kısa süreli tahminler. Konum Erzurum merkezdir.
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
      {valid ? (
        <MonthlyWeatherPanel key={month} month={month} />
      ) : (
        <p role="alert">Geçerli bir ay seçin.</p>
      )}
      {forecast ? (
        <ForecastPanel />
      ) : (
        <section className="carbon-card">
          <h3>Kısa süreli hava tahmini</h3>
          <button className="carbon-primary" onClick={() => setForecast(true)}>
            3 günlük tahmini getir
          </button>
        </section>
      )}
      <Link
        className="carbon-link"
        to={valid ? "/advice?month=" + encodeURIComponent(month) : "/advice"}
      >
        Hava koşullarına göre önerileri incele
      </Link>
    </section>
  );
}
