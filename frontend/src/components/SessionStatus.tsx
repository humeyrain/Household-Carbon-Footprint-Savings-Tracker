import { useAuth } from "../auth/useAuth";

export function SessionStatus() {
  const { status, error, refreshSession } = useAuth();

  if (status === "loading") {
    return (
      <main aria-busy="true">
        <h1>Carbon Tracker</h1>
        <p role="status">Oturum kontrol ediliyor...</p>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main>
        <h1>Baglanti hatasi</h1>

        <p role="alert">
          {error ?? "Sunucuya ulasilamadi."}
        </p>

        <button
          type="button"
          onClick={() => void refreshSession()}
        >
          Tekrar dene
        </button>
      </main>
    );
  }

  return null;
}
