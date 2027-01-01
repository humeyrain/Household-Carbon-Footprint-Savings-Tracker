import { useCallback } from "react";
import { getForecast, getMonthlyWeather } from "../services/weatherAdviceApi";
import { useReportQuery, useForecastQuery } from "../hooks/useReportQuery";
import {
  availabilityLabels,
  localTimestamp,
  metric,
  useClock,
  validUntil,
} from "../utils/weatherFormat";

const coverageNames: Record<string, string> = {
  temperature_2m_mean: "Ortalama sıcaklık",
  temperature_2m_min: "En düşük sıcaklık",
  temperature_2m_max: "En yüksek sıcaklık",
  precipitation_sum: "Toplam yağış",
  rain_sum: "Yağmur",
  snowfall_sum: "Kar",
  wind_speed_10m_max: "Rüzgâr",
  daylight_duration: "Gün ışığı",
  hdd: "HDD",
  snowfallDays: "Karlı gün",
  frostDays: "Donlu gün",
  hotDays: "Sıcak gün",
  dryDays: "Kuru gün",
};
export function MonthlyWeatherPanel({ month }: { month: string }) {
  const loader = useCallback(() => getMonthlyWeather(month), [month]);
  const { result, retry } = useReportQuery(loader);
  if (result.status === "loading")
    return (
      <section className="carbon-card" role="status">
        Geçmiş hava verileri alınıyor...
      </section>
    );
  if (result.status === "error")
    return (
      <section className="carbon-card">
        <p role="alert" className="carbon-error">
          {result.message}
        </p>
        <button className="carbon-secondary" onClick={retry}>
          Tekrar dene
        </button>
      </section>
    );
  const data = result.data;
  const preview =
    !data.isComplete && data.preview?.isComplete && data.preview.month === data.month
      ? data.preview
      : null;
  const view = preview ?? data;
  const current = data.today?.slice(0, 7) === data.month;
  const firstDay = current && data.today?.endsWith("-01");
  return (
    <section className="carbon-card">
      <div className="carbon-card-heading">
        <h3>Aylık meteorolojik veriler</h3>
        <span className="carbon-pill">
          {preview
            ? "Tam arşiv özeti"
            : firstDay
              ? "Ay başladı"
              : availabilityLabels[data.availability]}
        </span>
      </div>
      <p>
        {data.location.cityName} merkez · {data.month} · {view.availableDays}/{view.expectedDays}{" "}
        gün
      </p>
      {preview ? (
        <p className="carbon-notice">
          Bu özet <a href="https://open-meteo.com/">Open-Meteo</a> Best Match arşivinden hesaplandı.
          Karşılaştırmalarda kullanılan ERA5 verisi henüz tamamlanmadı ({data.availableDays}/
          {data.expectedDays} gün). Bu özet karşılaştırmalara dahil edilmez.
        </p>
      ) : (
        !data.isComplete && (
          <p className="carbon-warning">
            {firstDay
              ? "Ayın ilk günü henüz tamamlanmadı. Geçmiş veriler yaklaşık beş gün gecikmeyle yayımlanır. Güncel koşulları aşağıda görebilirsiniz."
              : current
                ? "Ay devam ediyor. ERA5 arşivi yaklaşık beş gün geriden gelir. Aylık sonuçlar veriler tamamlanınca gösterilir."
                : "Arşiv verileri eksik veya sağlayıcıya ulaşılamıyor. Eksik günler sıfır sayılmaz. Daha sonra yeniden deneyin."}
          </p>
        )
      )}
      {view.availableDays > 0 &&
        (view.isComplete ||
          Object.values(view.metricCoverage).some((m) => m.validDays === view.expectedDays)) && (
          <>
            <div className="carbon-kpi-grid">
              <article className="carbon-comparison-value">
                <span>Ortalama sıcaklık</span>
                <strong>{metric(view.averageTemperature, "°C")}</strong>
              </article>
              <article className="carbon-comparison-value">
                <span>Isıtma derece-gün (HDD)</span>
                <strong>{metric(view.totalHdd, "°C·gün")}</strong>
              </article>
              <article className="carbon-comparison-value">
                <span>Toplam yağış</span>
                <strong>{metric(view.totalPrecipitationMm, "mm")}</strong>
              </article>
              <article className="carbon-comparison-value">
                <span>Toplam kar</span>
                <strong>{metric(view.totalSnowfallCm, "cm")}</strong>
              </article>
            </div>
            <dl className="carbon-metrics">
              <div>
                <dt>En düşük / en yüksek sıcaklık</dt>
                <dd>
                  {metric(view.minimumTemperature, "°C")} / {metric(view.maximumTemperature, "°C")}
                </dd>
              </div>
              <div>
                <dt>Toplam yağmur</dt>
                <dd>{metric(view.totalRainfallMm, "mm")}</dd>
              </div>
              <div>
                <dt>Karlı / donlu gün</dt>
                <dd>
                  {metric(view.snowfallDays, "gün", 0)} / {metric(view.frostDays, "gün", 0)}
                </dd>
              </div>
              <div>
                <dt>Ortalama günlük en yüksek rüzgâr</dt>
                <dd>{metric(view.averageDailyMaxWindKmh, "km/sa")}</dd>
              </div>
              <div>
                <dt>Ortalama gün ışığı</dt>
                <dd>{metric(view.averageDaylightSeconds, "s", 0)}</dd>
              </div>
            </dl>
          </>
        )}
      <details className="carbon-details">
        <summary>Veri kaynağı ve hesaplama yöntemi</summary>
        <p>
          Kaynak: {data.source} · {view.sourceDataset} · Geçmiş hava verileri
        </p>
        <p>
          Isıtma ihtiyacı hesabında günlük ortalama sıcaklık 15 °C üstündeyse HDD sıfırdır; aksi
          halde 18 °C eksi günlük ortalama sıcaklık kullanılır. Aylık HDD günlük değerlerin
          toplamıdır.
        </p>
        <p>
          {preview?.saved ? "Arşiv kopyasının alınma zamanı" : "Son hesaplama"} ·{" "}
          {localTimestamp(view.calculatedAt)}
        </p>
        <ul>
          {Object.entries(view.metricCoverage).map(([key, value]) => (
            <li key={key}>
              {coverageNames[key] ?? key}: {value.validDays}/{value.expectedDays} gün
            </li>
          ))}
        </ul>
        <p>HDD, hava koşullarına bağlı ısıtma ihtiyacını gösterir. Binanın verimliliğini ölçmez.</p>
      </details>
      <button className="carbon-secondary" onClick={retry}>
        Verileri yeniden yükle
      </button>
    </section>
  );
}

export function ForecastPanel() {
  const { result, retry } = useForecastQuery(getForecast);
  const now = useClock();
  if (result.status === "loading")
    return (
      <section className="carbon-card" role="status">
        Hava tahmini alınıyor...
      </section>
    );
  if (result.status === "error")
    return (
      <section className="carbon-card">
        <p role="alert" className="carbon-error">
          {result.message}
        </p>
        <button className="carbon-secondary" onClick={retry}>
          Tekrar dene
        </button>
      </section>
    );
  const data = result.data;
  const fresh =
    validUntil(data.expiresAt, now) && ["AVAILABLE", "PARTIAL"].includes(data.availability);
  return (
    <section className="carbon-card">
      <div className="carbon-card-heading">
        <h3>Erzurum · 3 günlük tahmin</h3>
        <span className="carbon-pill">
          {
            availabilityLabels[
              fresh
                ? data.availability
                : data.availability === "UNAVAILABLE"
                  ? "UNAVAILABLE"
                  : "EXPIRED"
            ]
          }
        </span>
      </div>
      <p className="carbon-muted">
        <a href="https://open-meteo.com/" rel="noreferrer" target="_blank">
          {data.source}
        </a>{" "}
        · Tahminler değişebilir.
      </p>
      {!fresh ? (
        <p className="carbon-warning">
          Güncel tahmin alınamadı. Bir dakika içinde yeniden deneyeceğiz.
        </p>
      ) : (
        <>
          {data.availability === "PARTIAL" && (
            <p className="carbon-warning">Tahmin kısmi; eksik değerler — ile gösterilir.</p>
          )}
          {data.current && (
            <div className="carbon-comparison-value">
              <span>Sağlayıcının güncel koşulları · {data.current.time.replace("T", " ")}</span>
              <strong>{metric(data.current.temperature, "°C")}</strong>
              <span>
                Yağış: {metric(data.current.precipitationMm, "mm")} · Rüzgâr:{" "}
                {metric(data.current.windSpeedKmh, "km/sa")}
              </span>
            </div>
          )}
          <div className="carbon-kpi-grid">
            {data.days.map((day) => (
              <article key={day.date} className="carbon-comparison-value">
                <h4>{day.date}</h4>
                <strong>
                  {metric(day.temperatureMin, "°C")} / {metric(day.temperatureMax, "°C")}
                </strong>
                <span>Ortalama: {metric(day.temperatureMean, "°C")}</span>
                <span>Yağış: {metric(day.precipitationMm, "mm")}</span>
                <span>Yağmur: {metric(day.rainfallMm, "mm")}</span>
                <span>Kar: {metric(day.snowfallCm, "cm")}</span>
                <span>En yüksek rüzgâr: {metric(day.windSpeedMaxKmh, "km/sa")}</span>
              </article>
            ))}
          </div>
        </>
      )}
      <p className="carbon-muted">
        Alınma: {localTimestamp(data.fetchedAt)} · Geçerlilik sonu: {localTimestamp(data.expiresAt)}{" "}
        (Erzurum saati)
      </p>
      <button className="carbon-secondary" onClick={retry}>
        Tahmini yeniden yükle
      </button>
    </section>
  );
}
