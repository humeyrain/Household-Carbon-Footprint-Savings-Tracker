import { decimalInput, displayUnit, formatDecimal } from "../utils/reportFormat";
import { useMonthQuery } from "../hooks/useMonthQuery";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  createConsumption,
  deleteConsumption,
  getConsumption,
  resourceTypes,
  updateConsumption,
} from "../services/consumptionApi";
import type { ConsumptionList, ConsumptionRecord, ResourceType } from "../services/consumptionApi";
import { getMonthlyProfile } from "../services/householdApi";
import type { MonthlyProfile } from "../services/householdApi";
import { currentErzurumMonth, isAllowedMonth, validQuantity } from "../utils/period";
import { ResourceIcon } from "../components/ResourceIcon";
import "./HouseholdConsumption.css";

const resourceInfo: Record<ResourceType, { name: string; unit: string }> = {
  ELECTRICITY: { name: "Elektrik", unit: "kWh" },
  NATURAL_GAS: { name: "Doğal gaz", unit: "Sm³" },
  WATER: { name: "Su", unit: "m³" },
};
function ResourceCard({
  type,
  record,
  applicable,
  busy,
  save,
  remove,
}: {
  type: ResourceType;
  record?: ConsumptionRecord;
  applicable: boolean;
  busy: boolean;
  save: (quantity: string) => Promise<void>;
  remove: () => Promise<void>;
}) {
  const [quantity, setQuantity] = useState(decimalInput(record?.quantity));
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { name, unit } = resourceInfo[type];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = quantity.trim().replace(",", ".");
    if (!validQuantity(value)) {
      setError("Sıfır veya pozitif bir miktar girin (en fazla 3 ondalık basamak).");
      return;
    }
    setError("");
    setQuantity(decimalInput(value));
    await save(value);
  }

  return (
    <section className="carbon-card carbon-resource" data-resource={type}>
      <div className="carbon-card-heading">
        <h3>
          <ResourceIcon type={type} />
          {name}
        </h3>
        {(!applicable || !record) && (
          <span className="carbon-pill">{applicable ? "Eksik" : "Uygulanamaz"}</span>
        )}
      </div>
      {!applicable ? (
        <p className="carbon-muted">Bu ay doğal gaz haneye uygulanmıyor.</p>
      ) : (
        <form aria-label={name + " tüketimi"} onSubmit={submit} className="carbon-form">
          <fieldset disabled={busy}>
            <label>
              {name} miktarı ({displayUnit(record?.unit ?? unit)})
              <input
                type="text"
                inputMode="decimal"
                value={quantity}
                placeholder="Örn. 12,5"
                required
                onChange={(event) => {
                  setQuantity(event.target.value);
                  setError("");
                }}
              />
            </label>
            <p className="carbon-muted">
              {record
                ? "Tahmini emisyon: " + formatDecimal(record.estimatedEmissions) + " kg CO₂e"
                : "Henüz bir değer kaydedilmedi. Gerçek tüketim sıfırsa 0 girin."}
            </p>
            {error && (
              <p role="alert" className="carbon-error">
                {error}
              </p>
            )}
            <div className="carbon-actions">
              <button type="submit" className="carbon-primary">
                {record ? "Güncelle" : "Kaydet"}
              </button>
              {record && !confirmDelete && (
                <button
                  type="button"
                  className="carbon-danger"
                  onClick={() => setConfirmDelete(true)}
                >
                  Sil
                </button>
              )}
            </div>
            {confirmDelete && (
              <div className="carbon-confirm">
                <p>Bu tüketim kaydı silinsin mi?</p>
                <button
                  type="button"
                  className="carbon-danger"
                  onClick={() => {
                    setConfirmDelete(false);
                    void remove();
                  }}
                >
                  Silmeyi onayla
                </button>
                <button
                  type="button"
                  className="carbon-secondary"
                  onClick={() => setConfirmDelete(false)}
                >
                  Vazgeç
                </button>
              </div>
            )}
          </fieldset>
        </form>
      )}
    </section>
  );
}

function MonthConsumption({ month }: { month: string }) {
  const [data, setData] = useState<ConsumptionList | null>(null);
  const [context, setContext] = useState<MonthlyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([getConsumption(month), getMonthlyProfile(month)])
      .then(([list, profile]) => {
        if (active) {
          setData(list);
          setContext(profile);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Tüketim bilgileri alınamadı.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [month, attempt]);

  async function mutate(action: () => Promise<unknown>, message: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
      try {
        setData(await getConsumption(month));
      } catch {
        setData(null);
        setError("İşlem tamamlandı ancak liste yenilenemedi. Tekrar yükleyin.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "İşlem tamamlanamadı.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && (
        <div role="alert" className="carbon-error">
          {error}
        </div>
      )}
      {notice && (
        <p role="status" className="carbon-notice">
          {notice}
        </p>
      )}
      {loading && <p role="status">Tüketim bilgileri yükleniyor...</p>}
      {!loading && !data && (
        <button
          className="carbon-secondary"
          onClick={() => {
            setLoading(true);
            setError("");
            setAttempt((n) => n + 1);
          }}
        >
          Tekrar yükle
        </button>
      )}
      {data && (!context || data.completeness.status === "MISSING_CONTEXT") && (
        <section className="carbon-card">
          <h3>Önce aylık hane profilini oluşturun</h3>
          <p>Bu ay için hane özellikleri olmadan tüketim kaydedilemez.</p>
          <Link className="carbon-link" to={"/household?month=" + encodeURIComponent(month)}>
            Hane bilgilerine git
          </Link>
        </section>
      )}
      {data && context && data.completeness.status !== "MISSING_CONTEXT" && (
        <>
          {data.completeness.status !== "COMPLETE" && (
            <p className="carbon-notice" role="status">
              Eksik tüketimleri girin. Tüketim olmadıysa 0 yazın.
            </p>
          )}
          <div className="carbon-resource-grid">
            {resourceTypes.map((type) => {
              const record = data.records.find((item) => item.resourceType === type);
              return (
                <ResourceCard
                  key={type + ":" + (record?.id ?? "") + ":" + decimalInput(record?.quantity)}
                  type={type}
                  record={record}
                  applicable={type !== "NATURAL_GAS" || context.hasGas}
                  busy={busy}
                  save={(quantity) =>
                    mutate(
                      () =>
                        record
                          ? updateConsumption(record.id, quantity)
                          : createConsumption(month, type, quantity),
                      record ? "Tüketim güncellendi." : "Tüketim kaydedildi.",
                    )
                  }
                  remove={() =>
                    record
                      ? mutate(() => deleteConsumption(record.id), "Tüketim kaydı silindi.")
                      : Promise.resolve()
                  }
                />
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

export function ConsumptionPage() {
  const current = currentErzurumMonth();
  const [month, setMonth] = useMonthQuery(current);
  return (
    <section className="carbon-page">
      <h2>Tüketim Yönetimi</h2>
      <p className="carbon-muted">Yalnızca seçilen takvim ayına ait tüketimi girin.</p>
      <section className="carbon-card">
        <label className="carbon-month">
          Ay seçin
          <input
            type="month"
            max={current}
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          />
        </label>
      </section>
      {isAllowedMonth(month, current) ? (
        <MonthConsumption key={month} month={month} />
      ) : (
        <p role="alert">Geçerli bir ay seçin. Gelecek aylar kullanılamaz.</p>
      )}
    </section>
  );
}
