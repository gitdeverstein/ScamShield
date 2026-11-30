"use client";

import { useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import {
  createApiKey,
  getApiKeyUsage,
  listApiKeys,
  revokeApiKey,
  type ApiKeyOut,
  type ApiKeyUsageDay,
  type ApiKeyUsageOut,
} from "@/lib/api";
import { useI18n, type Dictionary } from "@/lib/i18n";
import {
  errorMessage,
  formatDateTime,
  formatDay,
  message,
  type Message,
} from "@/lib/i18n/format";

function limitsText(key: ApiKeyOut, t: Dictionary): string {
  if (key.limits) {
    return key.limits;
  }
  if (typeof key.daily_limit === "number") {
    return t.keys.requestsPerDay(key.daily_limit);
  }
  return t.keys.standardLimits;
}

function statusText(status: string, t: Dictionary): string {
  return status === "active"
    ? t.keys.active
    : status === "revoked"
      ? t.keys.revoked
      : status;
}

// Per-key usage: 14-day bars without any chart library, plus quota left.
function KeyUsagePanel({ keyId }: { keyId: string }) {
  const { t, locale } = useI18n();
  const [usage, setUsage] = useState<ApiKeyUsageOut | null>(null);
  const [error, setError] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setUsage(await getApiKeyUsage(keyId));
      } catch (e) {
        if (!cancelled) {
          setError(errorMessage(e, (d) => d.keys.usageError));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [keyId]);

  if (loading) {
    return <p role="status">{t.keys.loadingUsage}</p>;
  }
  if (error !== null) {
    return (
      <p className="form-error" role="alert" aria-live="assertive">
        {error.render(t)}
      </p>
    );
  }
  if (usage === null) {
    return null;
  }
  const days = Array.isArray((usage as { days?: unknown }).days)
    ? (usage.days as ApiKeyUsageDay[])
    : [];
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="usage-panel">
      <p className="usage-quota" aria-live="polite">
        {usage.today_remaining !== null
          ? t.keys.todayRemaining(usage.today_remaining, usage.daily_limit)
          : t.keys.usageBelow}
      </p>
      <ul className="usage-bars" aria-label={t.keys.usageChartLabel}>
        {days.map((d) => {
          const day = formatDay(d.date, locale);
          return (
            <li key={d.date} className="usage-row">
              <span className="usage-date">{day}</span>
              <span
                className="usage-bar"
                role="img"
                aria-label={t.keys.usageDay(day, d.count)}
              >
                <span
                  className="usage-fill"
                  style={{ width: `${Math.round((d.count / max) * 100)}%` }}
                />
              </span>
              <span className="usage-count">{t.keys.requests(d.count)}</span>
            </li>
          );
        })}
      </ul>
      {days.length === 0 && <p className="char-count">{t.keys.noUsage}</p>}
    </div>
  );
}

// Key rows hold names, codes, numbers and dates only, so a language switch
// re-renders them without asking the server again.
function ApiKeysInner() {
  const { t, locale } = useI18n();
  const [keys, setKeys] = useState<ApiKeyOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Message | null>(null);
  const [name, setName] = useState("");
  const [createError, setCreateError] = useState<Message | null>(null);
  const [creating, setCreating] = useState(false);
  // Full key is kept only until the user closes the box, then cleared.
  const [newKey, setNewKey] = useState<{ name: string; fullKey: string } | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState<string | null>(null);
  const [actionError, setActionError] = useState<Message | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await listApiKeys();
        if (!cancelled) {
          setKeys(data);
        }
      } catch (e) {
        if (!cancelled) {
          setError(errorMessage(e, (d) => d.keys.loadError));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (clean.length < 1 || clean.length > 50) {
      setCreateError(message((d) => d.keys.nameRule));
      return;
    }
    setCreateError(null);
    setCreating(true);
    try {
      const created = await createApiKey(clean);
      setKeys((prev) => [
        {
          id: created.id,
          name: created.name,
          prefix: created.prefix,
          status: "active",
          last_used: null,
        },
        ...prev,
      ]);
      setNewKey({ name: created.name, fullKey: created.full_key });
      setCopied(false);
      setName("");
    } catch (err) {
      setCreateError(errorMessage(err, (d) => d.keys.createError));
    } finally {
      setCreating(false);
    }
  }

  async function onRevoke(id: string) {
    setBusyId(id);
    setActionError(null);
    try {
      await revokeApiKey(id);
      setKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, status: "revoked" } : k))
      );
      setConfirmRevoke(null);
    } catch (err) {
      setActionError(errorMessage(err, (d) => d.keys.revokeError));
    } finally {
      setBusyId(null);
    }
  }

  async function onCopy() {
    if (newKey === null) {
      return;
    }
    try {
      await navigator.clipboard.writeText(newKey.fullKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function closeNewKey() {
    // Forget the secret immediately; it can never be shown again.
    setNewKey(null);
    setCopied(false);
  }

  if (loading) {
    return (
      <div>
        <h1>{t.keys.title}</h1>
        <p role="status">{t.keys.loading}</p>
      </div>
    );
  }

  return (
    <div>
      <h1>{t.keys.title}</h1>
      <p className="lede">{t.keys.lede}</p>

      {error !== null && (
        <p className="form-error" role="alert" aria-live="assertive">
          {error.render(t)}
        </p>
      )}

      {newKey !== null && (
        <section className="key-new-box" aria-label={t.keys.newKeyLabel}>
          <h2>{t.keys.copyNowTitle}</h2>
          <p className="key-warning" role="alert">
            <strong>{t.keys.warningTitle}</strong> {t.keys.warningText}
          </p>
          <p className="key-full">{newKey.fullKey}</p>
          <p className="key-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void onCopy()}
            >
              {copied ? t.keys.copied : t.keys.copy}
            </button>{" "}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeNewKey}
            >
              {t.common.close}
            </button>
          </p>
          {copied && (
            <p className="info-box" role="status">
              {t.keys.copiedHint}
            </p>
          )}
        </section>
      )}

      <section aria-label={t.keys.createSectionLabel}>
        <h2>{t.keys.newKeyTitle}</h2>
        <form className="check-form" onSubmit={(e) => void onCreate(e)} noValidate>
          <label className="field-label" htmlFor="key-name">
            {t.keys.nameLabel}
          </label>
          <input
            id="key-name"
            className="text-input auth-input"
            type="text"
            placeholder={t.keys.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            required
            aria-describedby="key-name-hint"
          />
          <p id="key-name-hint" className="char-count" aria-live="polite">
            {t.keys.nameCount(name.trim().length)}
          </p>
          {createError !== null && (
            <p className="form-error" role="alert" aria-live="assertive">
              {createError.render(t)}
            </p>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={creating}
            aria-busy={creating}
          >
            {creating ? t.keys.creating : t.keys.create}
          </button>
        </form>
      </section>

      <section aria-label={t.keys.listLabel}>
        <h2>{t.keys.listTitle(keys.length)}</h2>
        {actionError !== null && (
          <p className="form-error" role="alert" aria-live="assertive">
            {actionError.render(t)}
          </p>
        )}
        {keys.length === 0 ? (
          <p>{t.keys.empty}</p>
        ) : (
          <ul className="key-list">
            {keys.map((k) => (
              <li key={k.id} className="key-row">
                <p className="key-name">
                  <strong>{k.name}</strong>{" "}
                  <span
                    className={
                      k.status === "active"
                        ? "key-status key-active"
                        : "key-status key-revoked"
                    }
                  >
                    {k.status === "active" ? "● " : "○ "}
                    {statusText(k.status, t)}
                  </span>
                </p>
                <p className="key-meta">
                  {t.keys.startsWith}{" "}
                  <span className="defanged">{k.prefix}</span> ·{" "}
                  {limitsText(k, t)} ·{" "}
                  {k.last_used
                    ? t.keys.lastUsed(formatDateTime(k.last_used, locale))
                    : t.keys.neverUsed}
                </p>
                <details className="details-box">
                  <summary>{t.keys.seeUsage}</summary>
                  <KeyUsagePanel keyId={k.id} />
                </details>
                {k.status === "active" &&
                  (confirmRevoke === k.id ? (
                    <p className="key-actions">
                      <span>{t.keys.revokeQuestion} </span>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busyId === k.id}
                        onClick={() => void onRevoke(k.id)}
                      >
                        {busyId === k.id
                          ? t.keys.revoking
                          : t.keys.yesRevoke}
                      </button>{" "}
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => setConfirmRevoke(null)}
                      >
                        {t.keys.keepIt}
                      </button>
                    </p>
                  ) : (
                    <p className="key-actions">
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => setConfirmRevoke(k.id)}
                      >
                        {t.keys.revoke}
                      </button>
                    </p>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label={t.keys.howToLabel}>
        <h2>{t.keys.howToTitle}</h2>
        <p className="char-count">
          {t.keys.replaceBefore} <code>YOUR_API_KEY</code>{" "}
          {t.keys.replaceAfter}
        </p>
        <pre className="code-box" aria-label={t.keys.exampleLabel}>
{`curl https://scamshield.example/api/scan \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"type": "url", "input": "https://example.com/offer"}'`}
        </pre>
      </section>
    </div>
  );
}

export default function ApiKeysPage() {
  return (
    <RequireAuth>
      <ApiKeysInner />
    </RequireAuth>
  );
}
