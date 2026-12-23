import { useState, useRef } from "react";
import type { FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitting = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current) return;

    setError("");

    if (new TextEncoder().encode(password).length > 72) {
      setError("Şifre izin verilen uzunluğu aşıyor.");
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Giriş işlemi başarısız."
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Carbon Tracker</h1>
        <p>Erzurum - Hane Karbon Ayak İzi</p>

        <h2>Giriş Yap</h2>

        {location.state?.registered === true && (
          <p role="status" className="auth-success">
            Kaydınız başarılı. Şimdi giriş yapabilirsiniz.
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <fieldset disabled={loading}>
            <label htmlFor="login-email">
              E-posta adresi
            </label>

            <input
              id="login-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="login-password">
              Şifre
            </label>

            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              maxLength={72}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button
              type="button"
              className="password-toggle"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
            </button>

            {error && <p role="alert">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
            </button>
          </fieldset>
        </form>

        <p>
          Hesabınız yok mu?{" "}
          <Link to="/register">Kayıt Ol</Link>
        </p>
      </section>
    </main>
  );
}
