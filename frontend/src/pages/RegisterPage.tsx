import { useState, useRef } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../services/authApi";

export function RegisterPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitting = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current) return;

    setError("");

    if (password.length < 8) {
      setError("Şifre en az 8 karakter olmalıdır.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Şifre izin verilen uzunluğu aşıyor.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Şifreler eşleşmiyor.");
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      await registerUser({
        email: email.trim().toLowerCase(),
        password,
      });

      navigate("/login", {
        replace: true,
        state: { registered: true },
      });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Kayıt işlemi başarısız."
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

        <h2>Kayıt Ol</h2>

        <form onSubmit={handleSubmit}>
          <fieldset disabled={loading}>
            <label htmlFor="register-email">
              E-posta adresi
            </label>

            <input
              id="register-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="register-password">
              Şifre
            </label>

            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <label htmlFor="confirm-password">
              Şifre tekrar
            </label>

            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              maxLength={72}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />

            {error && <p role="alert">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? "Kayıt yapılıyor..." : "Kayıt Ol"}
            </button>
          </fieldset>
        </form>

        <p>
          Zaten hesabınız var mı?{" "}
          <Link to="/login">Giriş Yap</Link>
        </p>
      </section>
    </main>
  );
}
