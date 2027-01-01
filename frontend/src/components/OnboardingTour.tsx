import { useEffect, useRef, useState } from "react";
import adim1 from "../assets/tanitim/adim1.webp";
import adim2 from "../assets/tanitim/adim2.webp";
import adim3 from "../assets/tanitim/adim3.webp";
import adim4 from "../assets/tanitim/adim4.webp";
import { useAuth } from "../auth/useAuth";
import "./OnboardingTour.css";

const STORAGE_KEY = "carbon-tracker:tanitim-goruldu";

const steps = [
  { image: adim1, title: "Hesabını oluştur ve hane profilini ayarla" },
  { image: adim2, title: "Aylık tüketimlerini gir ve hesapla" },
  { image: adim3, title: "Raporları incele ve karşılaştır" },
  { image: adim4, title: "Hedef belirle ve tasarruf önerilerini uygula" },
];

function alreadySeen(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

// Tanıtım yalnızca hesaba giriş yapıldıktan sonra gösterilir.
export function OnboardingTour() {
  const { status, user } = useAuth();
  if (status !== "authenticated" || !user) return null;
  return <Tour key={user.id} storageKey={STORAGE_KEY + ":" + user.id} />;
}

function Tour({ storageKey }: { storageKey: string }) {
  const [open, setOpen] = useState(() => !alreadySeen(storageKey));
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  if (!open) return null;

  function close() {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // Depolama kapalıysa tanıtım bir sonraki açılışta yeniden gösterilir.
    }
    setOpen(false);
  }

  const last = index === steps.length - 1;
  const back = () => setIndex((i) => Math.max(0, i - 1));
  const next = () => setIndex((i) => Math.min(steps.length - 1, i + 1));

  return (
    <dialog
      ref={dialog}
      className="tour"
      aria-label="Uygulama tanıtımı"
      onClose={close}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") back();
        if (event.key === "ArrowRight") next();
      }}
    >
      <div className="tour-header">
        <span aria-live="polite">
          Adım {index + 1} / {steps.length}
        </span>
        <button type="button" className="tour-skip" onClick={close}>
          Atla ✕
        </button>
      </div>
      <img className="tour-image" src={steps[index].image} alt={steps[index].title} />
      <div className="tour-footer">
        <button type="button" className="tour-back" onClick={back} disabled={index === 0}>
          Geri
        </button>
        <div className="tour-dots">
          {steps.map((step, i) => (
            <button
              key={step.title}
              type="button"
              aria-label={"Adım " + (i + 1)}
              aria-current={i === index ? "step" : undefined}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
        <button type="button" className="tour-next" onClick={last ? close : next}>
          {last ? "Kapat ve başla" : "İleri"}
        </button>
      </div>
    </dialog>
  );
}
