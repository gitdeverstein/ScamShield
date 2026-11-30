"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QrUpload from "@/components/QrUpload";
import { postScan, type ScanType } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { errorMessage, message, type Message } from "@/lib/i18n/format";

const MAX_LEN = 2048;

type Tab = ScanType | "qr";

const TABS: Tab[] = ["url", "message", "upi", "qr"];

export default function Home() {
  const router = useRouter();
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("url");
  const [input, setInput] = useState("");
  const [error, setError] = useState<Message | null>(null);
  const [loading, setLoading] = useState(false);

  const active = t.home.tabs[tab];
  const remaining = MAX_LEN - input.length;

  async function onCheck() {
    if (tab === "qr") {
      return;
    }
    const text = input.trim();
    if (text.length === 0) {
      setError(message((d) => d.home.empty));
      return;
    }
    if (text.length > MAX_LEN) {
      setError(message((d) => d.home.tooLong(MAX_LEN)));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await postScan({ type: tab, input: text });
      router.push(`/scan/${encodeURIComponent(result.scan_id)}`);
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>{t.home.title}</h1>
      <p className="lede">{t.home.lede}</p>

      <div className="tabs" role="tablist" aria-label={t.home.tabsLabel}>
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "tab tab-active" : "tab"}
            onClick={() => {
              setTab(id);
              setError(null);
            }}
          >
            {t.home.tabs[id].label}
          </button>
        ))}
      </div>

      {tab === "qr" ? (
        <QrUpload />
      ) : (
      <form
        className="check-form"
        onSubmit={(e) => {
          e.preventDefault();
          void onCheck();
        }}
      >
        <label className="field-label" htmlFor="check-input">
          {active.fieldLabel}
        </label>
        <textarea
          id="check-input"
          className="text-input"
          rows={4}
          maxLength={MAX_LEN + 100}
          placeholder={active.placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-describedby="char-count"
        />
        <p id="char-count" className="char-count" aria-live="polite">
          {t.home.charactersLeft(remaining)}
        </p>
        {error !== null && (
          <p className="form-error" role="alert">
            {error.render(t)}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
          aria-busy={loading}
        >
          {loading ? t.common.checking : t.home.submit}
        </button>
      </form>
      )}

      <p className="privacy-note">{t.home.privacy}</p>
    </div>
  );
}
