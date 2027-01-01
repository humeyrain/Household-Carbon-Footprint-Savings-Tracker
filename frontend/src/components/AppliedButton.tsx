import { useContext, useState } from "react";
import { AuthContext } from "../auth/AuthContext";
import type { Recommendation } from "../services/weatherAdviceApi";
import { appliedKey, readApplied } from "../utils/applied";

export function AppliedButton({ item }: { item: Recommendation }) {
  const user = useContext(AuthContext)?.user;
  if (!user) return null;
  const storageKey = appliedKey(user.id, item);
  return <Toggle key={storageKey} storageKey={storageKey} title={item.title} />;
}
function Toggle({ storageKey, title }: { storageKey: string; title: string }) {
  const [applied, setApplied] = useState(() => readApplied(storageKey));
  const [temporary, setTemporary] = useState(false);
  function toggle() {
    try {
      if (applied) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, "1");
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
    setApplied(!applied);
  }
  return (
    <div className="advice-action">
      <button
        type="button"
        className={applied ? "carbon-primary" : "carbon-secondary"}
        onClick={toggle}
        aria-label={"Uyguladım · " + title}
        aria-pressed={applied}
        title={applied ? "İşareti kaldır" : "Bu tarayıcıda işaretle"}
      >
        Uyguladım{applied ? " ✓" : ""}
      </button>
      {temporary && <small role="status">İşaret bu tarayıcıya kaydedilemedi.</small>}
    </div>
  );
}
