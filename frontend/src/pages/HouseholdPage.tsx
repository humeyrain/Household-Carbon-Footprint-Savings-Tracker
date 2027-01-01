import { useMonthQuery } from "../hooks/useMonthQuery";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HouseholdForm } from "../components/HouseholdForm";
import {
  getHousehold,
  getMonthlyProfile,
  saveHousehold,
  saveMonthlyProfile,
} from "../services/householdApi";
import type { HouseholdProfile, MonthlyProfile } from "../services/householdApi";
import { currentErzurumMonth, isCalendarMonth } from "../utils/period";
import "./HouseholdConsumption.css";

function MonthlyContext({
  month,
  defaults,
  isFuture,
}: {
  month: string;
  defaults: HouseholdProfile;
  isFuture: boolean;
}) {
  const [record, setRecord] = useState<MonthlyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void getMonthlyProfile(month)
      .then((data) => {
        if (active) {
          setRecord(data);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Aylık profil alınamadı.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [month, attempt]);

  if (loading) return <p role="status">Aylık hane bilgileri yükleniyor...</p>;
  if (error)
    return (
      <div>
        <p role="alert" className="carbon-error">
          {error}
        </p>
        <button
          className="carbon-secondary"
          onClick={() => {
            setLoading(true);
            setError("");
            setAttempt((n) => n + 1);
          }}
        >
          Tekrar dene
        </button>
      </div>
    );

  return (
    <>
      {isFuture && (
        <p className="carbon-muted">
          Gelecek ayın hane özelliklerini kontrol edip onaylayın. Bu profil hedef planlaması
          içindir; tüketim kaydı ay başladığında yapılabilir.
        </p>
      )}
      <p className="carbon-muted">
        {record
          ? "Bu ayın kayıtlı hane bilgilerini düzenleyebilirsiniz."
          : "Bu ay için kayıt yok. Genel profilden hazırlanan taslağı kontrol edip kaydedin."}
      </p>
      <HouseholdForm
        initial={record ?? defaults}
        defaults={defaults}
        label="Aylık hane profili"
        savedMessage="Aylık hane bilgileri kaydedildi."
        onSave={async (fields) => {
          setRecord(await saveMonthlyProfile(month, fields));
        }}
      />
      {record &&
        (isFuture ? (
          <Link className="carbon-link" to={"/goals?month=" + encodeURIComponent(month)}>
            Bu ayın karbon hedefini belirle
          </Link>
        ) : (
          <Link className="carbon-link" to={"/consumption?month=" + encodeURIComponent(month)}>
            Bu ayın tüketim kayıtlarına git
          </Link>
        ))}
    </>
  );
}
export function HouseholdPage() {
  const [profile, setProfile] = useState<HouseholdProfile | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const current = currentErzurumMonth();
  const [month, setMonth] = useMonthQuery(current, true);
  useEffect(() => {
    let active = true;
    void getHousehold()
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Hane bilgileri alınamadı.");
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <section className="carbon-page">
      <h2>Hane Bilgileri</h2>
      <p className="carbon-muted">Hane bilgilerinin yönetimi</p>
      {error && (
        <div className="carbon-card">
          <p role="alert" className="carbon-error">
            {error}
          </p>
          <button
            className="carbon-secondary"
            onClick={() => {
              setError("");
              setAttempt((n) => n + 1);
            }}
          >
            Tekrar dene
          </button>
        </div>
      )}
      {!profile && !error && <p role="status">Hane bilgileri yükleniyor...</p>}
      {profile && (
        <>
          <section className="carbon-card">
            <div className="carbon-card-heading">
              <h3>Genel hane profili</h3>
              <span className="carbon-pill">
                {profile.profileCompleted ? "Tamamlandı" : "Eksik"}
              </span>
            </div>
            <p className="carbon-muted">
              Genel profil, yeni aylık kayıtlar için başlangıç bilgilerini sağlar. Önceki ayları
              değiştirmez.
            </p>
            <HouseholdForm
              label="Genel hane profili"
              initial={profile}
              savedMessage="Genel hane profili kaydedildi."
              onSave={async (fields) => {
                setProfile(await saveHousehold(fields));
              }}
            />
          </section>
          <section className="carbon-card">
            <h3>Aylık hane özellikleri</h3>
            <label className="carbon-month">
              Ay seçin
              <input
                type="month"
                min="0001-01"
                max="9999-12"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
              />
            </label>
            {!isCalendarMonth(month) ? (
              <p role="alert">Geçerli bir ay seçin.</p>
            ) : !profile.profileCompleted ? (
              <p>Önce genel hane profilinizi kaydedin.</p>
            ) : (
              <MonthlyContext
                key={month}
                month={month}
                defaults={profile}
                isFuture={month > current}
              />
            )}
          </section>
        </>
      )}
    </section>
  );
}
