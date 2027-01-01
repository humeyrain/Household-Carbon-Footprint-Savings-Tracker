import { clearApplied } from "../utils/applied";
import { useState } from "react";
import type { FormEvent } from "react";
import { ApiError } from "../services/apiClient";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import "./AuthenticatedLayout.css";

const navigation = [
  { to: "/dashboard", label: "Genel Bakış" },
  { to: "/household", label: "Hanem" },
  { to: "/consumption", label: "Tüketim" },
  { to: "/reports", label: "Raporlar" },
  { to: "/comparison", label: "Karşılaştırmalar" },
  { to: "/weather", label: "Hava Durumu" },
  { to: "/advice", label: "Öneriler" },
  { to: "/goals", label: "Hedefler" },
];

export function AuthenticatedLayout() {
  const { user, logout, deleteAccount } = useAuth();
  const navigate = useNavigate();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const [showDeletion, setShowDeletion] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletionError, setDeletionError] = useState<string | null>(null);

  function closeDeletion() {
    setShowDeletion(false);
    setPassword("");
    setConfirmed(false);
    setDeletionError(null);
  }

  async function handleDeletion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDeleting || isLoggingOut || !confirmed || !password) return;
    setIsDeleting(true);
    setDeletionError(null);
    try {
      await deleteAccount(password);
      if (user) clearApplied(user.id);
      closeDeletion();
      navigate("/login", { replace: true });
    } catch (error) {
      setPassword("");
      setConfirmed(false);
      setDeletionError(
        error instanceof ApiError && error.code === "INVALID_CREDENTIALS"
          ? "Parolanız hatalı veya oturumunuz geçersiz. Hesap silinmedi."
          : "Hesap silme işlemi doğrulanamadı. Oturumunuzu kontrol edip tekrar deneyin.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleLogout() {
    if (isLoggingOut || isDeleting) return;

    setIsLoggingOut(true);
    setLogoutError(null);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Çıkış işlemi tamamlanamadı. Lütfen tekrar deneyin.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="authenticated-shell">
      <div className="account-main">
        <header className="authenticated-toolbar">
          <div className="authenticated-brand">
            <span>Carbon Tracker</span>
            <small>Erzurum</small>
          </div>

          <div className="authenticated-account">
            <span className="authenticated-email">{user?.email}</span>

            <button
              type="button"
              className="authenticated-logout"
              onClick={handleLogout}
              disabled={isLoggingOut || isDeleting}
            >
              {isLoggingOut ? "Çıkış yapılıyor..." : "Çıkış Yap"}
            </button>
          </div>
        </header>

        <nav className="authenticated-navigation" aria-label="Uygulama menüsü">
          {navigation.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {logoutError && (
          <p className="authenticated-error" role="alert">
            {logoutError}
          </p>
        )}

        <div className="authenticated-content">
          <Outlet />
        </div>
      </div>
      <footer className="account-controls">
        <button
          type="button"
          className="authenticated-logout"
          onClick={() => {
            if (showDeletion) closeDeletion();
            else setShowDeletion(true);
          }}
          disabled={isLoggingOut || isDeleting}
          aria-expanded={showDeletion}
          aria-controls={showDeletion ? "account-deletion" : undefined}
        >
          Hesabımı sil
        </button>
      </footer>
      {showDeletion && (
        <section
          id="account-deletion"
          className="account-deletion"
          aria-labelledby="account-deletion-heading"
        >
          <h2 id="account-deletion-heading">Hesabı kalıcı olarak sil</h2>
          <p>
            Hesabınız, hane bilgileriniz, tüketim kayıtlarınız ve hedefleriniz kalıcı olarak
            silinir. Bu işlem geri alınamaz.
          </p>
          <form onSubmit={handleDeletion}>
            <label htmlFor="deletion-password">Mevcut parola</label>
            <input
              id="deletion-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              disabled={isDeleting}
              onChange={(event) => setPassword(event.target.value)}
            />
            <label className="account-deletion-confirmation">
              <input
                type="checkbox"
                checked={confirmed}
                required
                disabled={isDeleting}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              Hesabımın ve kişisel verilerimin kalıcı olarak silinmesini onaylıyorum.
            </label>
            {deletionError && (
              <p role="alert" className="authenticated-error">
                {deletionError}
              </p>
            )}
            <div className="account-deletion-actions">
              <button
                type="submit"
                disabled={isDeleting || isLoggingOut || !confirmed || !password}
              >
                {isDeleting ? "Siliniyor..." : "Hesabı kalıcı olarak sil"}
              </button>
              <button type="button" onClick={closeDeletion} disabled={isDeleting}>
                Vazgeç
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
