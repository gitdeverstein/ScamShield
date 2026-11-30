"use client";

import { useState } from "react";
import { SCAM_TYPES, submitReport, type ScamType } from "@/lib/api";
import { useI18n, type Language } from "@/lib/i18n";
import { errorMessage, message, type Message } from "@/lib/i18n/format";
import { getRequestLanguage } from "@/lib/i18n/store";

const MIN_LEN = 10;
const MAX_LEN = 2000;

// Report a scam: scam type + description + optional target.
// Success text comes from the backend message; errors are friendly by status.
export default function ReportForm() {
  const { t } = useI18n();
  const [scamType, setScamType] = useState<ScamType>("phishing");
  const [content, setContent] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState<Message | null>(null);
  // Server text, kept with the language it was written in.
  const [done, setDone] = useState<{ text: string; lang: Language } | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  const trimmedLen = content.trim().length;
  const remaining = MAX_LEN - content.length;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = content.trim();
    if (text.length < MIN_LEN) {
      setError(message((d) => d.report.tooShort(MIN_LEN, text.length)));
      return;
    }
    if (content.length > MAX_LEN) {
      setError(message((d) => d.report.tooLong(MAX_LEN)));
      return;
    }
    const cleanTarget = target.trim();
    if (cleanTarget.length > 500) {
      setError(message((d) => d.report.targetTooLong));
      return;
    }
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      const lang = getRequestLanguage();
      const res = await submitReport({
        scam_type: scamType,
        content: text,
        ...(cleanTarget ? { target: cleanTarget } : {}),
      });
      // Show the backend thanks message word for word, then clear the form.
      setDone({ text: res.message, lang });
      setScamType("phishing");
      setContent("");
      setTarget("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="warn-box" role="note">
        <strong>{t.report.safetyTitle}</strong> {t.report.safetyText}
      </p>
      <form className="check-form" onSubmit={(e) => void onSubmit(e)} noValidate>
        <label className="field-label" htmlFor="report-type">
          {t.report.typeLabel}
        </label>
        <select
          id="report-type"
          className="text-input auth-input"
          value={scamType}
          onChange={(e) => setScamType(e.target.value as ScamType)}
        >
          {SCAM_TYPES.map((value) => (
            <option key={value} value={value}>
              {t.scamTypes[value]}
            </option>
          ))}
        </select>

        <label className="field-label" htmlFor="report-content">
          {t.report.whatHappened}
        </label>
        <textarea
          id="report-content"
          className="text-input"
          rows={5}
          placeholder={t.report.contentPlaceholder}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          aria-describedby="report-count"
          required
        />
        <p id="report-count" className="char-count" aria-live="polite">
          {trimmedLen < MIN_LEN
            ? t.report.moreNeeded(MIN_LEN - trimmedLen, MIN_LEN, MAX_LEN)
            : t.report.charactersLeft(remaining, MAX_LEN)}
        </p>

        <label className="field-label" htmlFor="report-target">
          {t.report.targetLabel}{" "}
          <span className="optional-tag">{t.report.optional}</span>
        </label>
        <input
          id="report-target"
          className="text-input auth-input"
          type="text"
          placeholder={t.report.targetPlaceholder}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          maxLength={600}
          autoComplete="off"
        />

        {error !== null && (
          <p className="form-error" role="alert" aria-live="assertive">
            {error.render(t)}
          </p>
        )}
        {done !== null && (
          <p
            className="info-box"
            role="status"
            aria-live="polite"
            lang={done.lang}
          >
            {done.text}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? t.report.sending : t.report.submit}
        </button>
      </form>
    </div>
  );
}
