import { useState } from "react";
import type { FormEvent } from "react";
import type { HouseholdFields, HouseholdProfile, HeatingType } from "../services/householdApi";

type Initial = Partial<HouseholdProfile> | HouseholdFields;
type Props = {
  initial: Initial;
  defaults?: Initial;
  onSave: (fields: HouseholdFields) => Promise<unknown>;
  savedMessage: string;
  label: string;
};

const heatingLabels: Record<HeatingType, string> = {
  NATURAL_GAS: "Bireysel doğal gaz",
  CENTRAL: "Merkezi ısıtma",
  ELECTRIC: "Elektrikli ısıtma",
  STOVE: "Soba",
  OTHER: "Diğer",
};

type Draft = Omit<HouseholdFields, "members" | "heatingType"> & {
  members: string;
  heatingType: HeatingType | "";
};

function draft(initial: Initial): Draft {
  return {
    members: initial.members == null ? "" : String(initial.members),
    hasGas: initial.hasGas ?? false,
    heatingType: initial.heatingType ?? "",
    gasIncludesHeating: initial.gasIncludesHeating ?? false,
    usesElectricHeater: initial.usesElectricHeater ?? false,
    usesAirConditioner: initial.usesAirConditioner ?? false,
    hasGarden: initial.hasGarden ?? false,
  };
}

export function HouseholdForm({ initial, defaults, onSave, savedMessage, label }: Props) {
  const [form, setForm] = useState(() => draft(initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setNotice("");
    setError("");
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    const members = Number(form.members);
    if (!Number.isInteger(members) || members < 1 || members > 30 || !form.heatingType) {
      setError("Hane kişi sayısını (1–30) ve ısıtma türünü kontrol edin.");
      return;
    }
    if (form.heatingType === "NATURAL_GAS" && (!form.hasGas || !form.gasIncludesHeating)) {
      setError(
        "Bireysel doğal gazlı ısıtma için doğal gaz ve ısıtma seçenekleri işaretlenmelidir.",
      );
      return;
    }
    setBusy(true);
    try {
      await onSave({ ...form, members, heatingType: form.heatingType });
      setNotice(savedMessage);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Hane bilgileri kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="carbon-form" aria-label={label} onSubmit={submit}>
      <fieldset disabled={busy}>
        <div className="carbon-fields">
          <label>
            Hane kişi sayısı
            <input
              type="number"
              min="1"
              max="30"
              step="1"
              required
              value={form.members}
              onChange={(event) => update("members", event.target.value)}
            />
          </label>
          <label>
            Isıtma türü
            <select
              required
              value={form.heatingType}
              onChange={(event) => update("heatingType", event.target.value as HeatingType | "")}
            >
              <option value="">Seçiniz</option>
              {Object.entries(heatingLabels).map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="carbon-checks">
          <label>
            <input
              type="checkbox"
              checked={form.hasGas}
              onChange={(event) => {
                const hasGas = event.target.checked;
                setForm((previous) => ({
                  ...previous,
                  hasGas,
                  gasIncludesHeating: hasGas && previous.gasIncludesHeating,
                }));
                setNotice("");
                setError("");
              }}
            />{" "}
            Doğal gaz bağlantısı var
          </label>
          <label>
            <input
              type="checkbox"
              disabled={!form.hasGas}
              checked={form.gasIncludesHeating}
              onChange={(event) => update("gasIncludesHeating", event.target.checked)}
            />{" "}
            Doğal gaz ısıtmada kullanılıyor
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.usesElectricHeater}
              onChange={(event) => update("usesElectricHeater", event.target.checked)}
            />{" "}
            Elektrikli ısıtıcı kullanılıyor
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.usesAirConditioner}
              onChange={(event) => update("usesAirConditioner", event.target.checked)}
            />{" "}
            Klima kullanılıyor
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.hasGarden}
              onChange={(event) => update("hasGarden", event.target.checked)}
            />{" "}
            Bahçe var
          </label>
        </div>
        <div className="carbon-actions">
          <button type="submit" className="carbon-primary">
            {busy ? "Kaydediliyor..." : "Kaydet"}
          </button>
          {defaults && (
            <button
              type="button"
              className="carbon-secondary"
              onClick={() => {
                setForm(draft(defaults));
                setError("");
                setNotice("");
              }}
            >
              Genel profilden doldur
            </button>
          )}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="carbon-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="carbon-notice">
          {notice}
        </p>
      )}
    </form>
  );
}
