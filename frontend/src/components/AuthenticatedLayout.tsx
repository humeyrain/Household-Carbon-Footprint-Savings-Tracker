import { useState } from "react";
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
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError(null);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError(
        "Çıkış işlemi tamamlanamadı. Lütfen tekrar deneyin."
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="authenticated-shell">
      <header className="authenticated-toolbar">
        <div className="authenticated-brand">
          <span>Carbon Tracker</span>
          <small>Erzurum</small>
        </div>

        <div className="authenticated-account">
          <span className="authenticated-email">
            {user?.email}
          </span>

          <button
            type="button"
            className="authenticated-logout"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? "Çıkış yapılıyor..." : "Çıkış Yap"}
          </button>
        </div>
      </header>

      <nav
        className="authenticated-navigation"
        aria-label="Uygulama menüsü"
      >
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
  );
}
