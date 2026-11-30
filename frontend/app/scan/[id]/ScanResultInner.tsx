"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import FindingsList from "@/components/FindingsList";
import VerdictCard from "@/components/VerdictCard";
import { ApiError, getScan, type ScanResponse } from "@/lib/api";
import { defangUrl } from "@/lib/defang";
import { useI18n } from "@/lib/i18n";
import { errorMessage, type Message } from "@/lib/i18n/format";
import ScanLoading from "./ScanLoading";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: Message; notFound: boolean }
  | { kind: "done"; id: string; scan: ScanResponse };

export default function ScanResultInner() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { lang, ready, t } = useI18n();
  const [state, setState] = useState<State>({ kind: "loading" });

  // The summary, explanations and notes are written by the server in the
  // requested language, so a language switch fetches the scan again.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    getScan(id)
      .then((scan) => {
        if (!cancelled) setState({ kind: "done", id, scan });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const err = e instanceof ApiError ? e : null;
        // A failed refresh keeps the result that is already on screen.
        setState((previous) =>
          previous.kind === "done" && previous.id === id
            ? previous
            : {
                kind: "error",
                message: errorMessage(e),
                notFound: err?.status === 404,
              }
        );
      });
    return () => {
      cancelled = true;
    };
  }, [id, lang, ready]);

  if (state.kind === "loading") {
    return <ScanLoading />;
  }

  if (state.kind === "error") {
    return (
      <div>
        <h1>{state.notFound ? t.scan.notFoundTitle : t.scan.errorTitle}</h1>
        <p role="alert">{state.message.render(t)}</p>
        <p>
          <Link className="btn btn-primary" href="/">
            {t.common.checkAnother}
          </Link>
        </p>
      </div>
    );
  }

  const { scan } = state;
  return (
    <div>
      <VerdictCard verdict={scan.verdict} riskScore={scan.risk_score} />

      {/* The action comes with the verdict, before any evidence. */}
      <section aria-label={t.scan.summaryLabel}>
        <h2>{t.scan.summaryTitle}</h2>
        <p className="todo-text">{scan.summary}</p>
      </section>

      {scan.type === "qr" && (
        <p className="qr-note-box" role="note">
          {t.scan.qrWarning}
        </p>
      )}

      <section aria-label={t.scan.warningSigns}>
        <h2>{t.scan.warningSigns}</h2>
        <FindingsList
          findings={scan.findings}
          examined={scan.verdict !== "unknown"}
        />
      </section>

      {scan.notes.length > 0 && (
        <section aria-label={t.scan.notes}>
          <h2>{t.scan.notes}</h2>
          <ul>
            {scan.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </section>
      )}

      {scan.redirect_chain.length > 0 && (
        <section aria-label={t.scan.linkPathLabel}>
          <h2>{t.scan.linkPathTitle}</h2>
          <ol>
            {scan.redirect_chain.map((u, i) => (
              <li key={i}>
                <code className="defanged">{defangUrl(u)}</code>
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="safety-line">{t.scan.safetyLine}</p>

      <p>
        <Link className="btn btn-primary" href="/">
          {t.common.checkAnother}
        </Link>
      </p>
    </div>
  );
}
