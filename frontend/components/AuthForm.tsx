"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ApiError,
  getMe,
  login,
  register,
  type AuthUser,
} from "@/lib/api";
import { useI18n, type Language } from "@/lib/i18n";
import { errorMessage, message, type Message } from "@/lib/i18n/format";
import { getRequestLanguage } from "@/lib/i18n/store";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Shared login/register form. Pages pass onAuth to receive the user after login.
export default function AuthForm({
  mode,
  onAuth,
}: {
  mode: "login" | "register";
  onAuth?: (user: AuthUser) => void;
}) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<Message | null>(null);
  // Server text, kept with the language it was written in.
  const [done, setDone] = useState<{ text: string; lang: Language } | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  const isLogin = mode === "login";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!EMAIL_RE.test(cleanEmail)) {
      setError(message((d) => d.auth.invalidEmail));
      return;
    }
    if (password.length < 10 || password.length > 128) {
      const length = password.length;
      setError(message((d) => d.auth.passwordRule(length)));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      if (isLogin) {
        await login({ email: cleanEmail, password });
        onAuth?.(await getMe());
      } else {
        // Show the backend's generic message word for word.
        const lang = getRequestLanguage();
        const res = await register({ email: cleanEmail, password });
        setDone({ text: res.message, lang });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && isLogin) {
        // Always the same generic words, whether the email or password was wrong.
        setError(message((d) => d.auth.invalidCredentials));
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="check-form" onSubmit={(e) => void onSubmit(e)} noValidate>
      <label className="field-label" htmlFor="auth-email">
        {t.auth.email}
      </label>
      <input
        id="auth-email"
        className="text-input auth-input"
        type="email"
        autoComplete="email"
        placeholder={t.auth.emailPlaceholder}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <label className="field-label" htmlFor="auth-password">
        {t.auth.password}
      </label>
      <div className="password-row">
        <input
          id="auth-password"
          className="text-input auth-input"
          type={showPassword ? "text" : "password"}
          autoComplete={isLogin ? "current-password" : "new-password"}
          placeholder={t.auth.passwordPlaceholder}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          aria-describedby="password-hint"
        />
        <button
          type="button"
          className="btn btn-ghost"
          aria-pressed={showPassword}
          aria-label={
            showPassword ? t.auth.hidePassword : t.auth.showPassword
          }
          onClick={() => setShowPassword((s) => !s)}
        >
          {showPassword ? t.auth.hide : t.auth.show}
        </button>
      </div>
      <p id="password-hint" className="char-count" aria-live="polite">
        {t.auth.passwordRule(password.length)}
      </p>
      {error !== null && (
        <p className="form-error" role="alert">
          {error.render(t)}
        </p>
      )}
      {done !== null && (
        <div>
          <p className="info-box" role="status" lang={done.lang}>
            {done.text}
          </p>
          <p>
            <Link className="btn btn-primary" href="/login">
              {t.auth.goToLogin}
            </Link>
          </p>
        </div>
      )}
      {done === null && (
        <button
          type="submit"
          className="btn btn-primary"
          disabled={busy}
          aria-busy={busy}
        >
          {busy
            ? t.auth.pleaseWait
            : isLogin
              ? t.common.logIn
              : t.common.register}
        </button>
      )}
    </form>
  );
}
