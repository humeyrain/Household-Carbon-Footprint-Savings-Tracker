import { useState } from "react";
import {
  checkBackend,
  checkDatabase,
} from "./services/healthApi";

import "./App.css";

type ConnectionStatus =
  | "idle"
  | "checking"
  | "connected"
  | "disconnected";

function getStatusText(
  status: ConnectionStatus
): string {
  switch (status) {
    case "connected":
      return "Bağlı";
    case "disconnected":
      return "Bağlantı kurulamadı";
    case "checking":
      return "Kontrol ediliyor...";
    default:
      return "Henüz kontrol edilmedi";
  }
}

function App() {
  const [backendStatus, setBackendStatus] =
    useState<ConnectionStatus>("idle");

  const [databaseStatus, setDatabaseStatus] =
    useState<ConnectionStatus>("idle");

  const [loading, setLoading] = useState(false);

  async function handleCheckConnections() {
    setLoading(true);

    setBackendStatus("checking");
    setDatabaseStatus("checking");

    try {
      const backendConnected =
        await checkBackend();

      setBackendStatus(
        backendConnected
          ? "connected"
          : "disconnected"
      );

      if (backendConnected) {
        const databaseConnected =
          await checkDatabase();

        setDatabaseStatus(
          databaseConnected
            ? "connected"
            : "disconnected"
        );
      } else {
        setDatabaseStatus("idle");
      }
    } finally {
      setLoading(false);
    }
  }

  const allConnected =
    backendStatus === "connected" &&
    databaseStatus === "connected";

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>Carbon Tracker</h1>

          <p>Erzurum · Hane Karbon Ayak İzi</p>
        </div>
      </header>

      <main className="main-content">
        <p className="eyebrow">
          GELİŞTİRME ORTAMI
        </p>

        <h2>Sistem Bağlantı Kontrolü</h2>

        <p className="description">
          Household Carbon Footprint &amp;
          Savings Tracker
        </p>

        <section
          className="status-list"
          aria-live="polite"
        >
          <article className="status-card">
            <div>
              <h3>Frontend</h3>
              <p>React + TypeScript + Vite</p>
            </div>

            <span className="status connected">
              Bağlı
            </span>
          </article>

          <article className="status-card">
            <div>
              <h3>Backend</h3>
              <p>Node.js + Express</p>
            </div>

            <span
              className={`status ${backendStatus}`}
            >
              {getStatusText(backendStatus)}
            </span>
          </article>

          <article className="status-card">
            <div>
              <h3>Veritabanı</h3>
              <p>PostgreSQL</p>
            </div>

            <span
              className={`status ${databaseStatus}`}
            >
              {getStatusText(databaseStatus)}
            </span>
          </article>
        </section>

        <button
          className="check-button"
          onClick={handleCheckConnections}
          disabled={loading}
        >
          {loading
            ? "Kontrol ediliyor..."
            : "Bağlantıları Kontrol Et"}
        </button>

        {allConnected && (
          <div
            className="success-message"
            role="status"
          >
            Üç katman arasındaki temel bağlantılar
            başarıyla doğrulandı.
          </div>
        )}

        <footer>
          Three-Tier Architecture · Modular Monolith
        </footer>
      </main>
    </div>
  );
}

export default App;