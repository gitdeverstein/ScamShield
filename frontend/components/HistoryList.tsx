"use client";

import Link from "next/link";
import type { ScanHistoryItem } from "@/lib/api";
import { verdictInfo } from "@/components/VerdictCard";
import { useI18n } from "@/lib/i18n";
import { codeLabel, formatDateTime } from "@/lib/i18n/format";

// Presentational history list: rows link to results, plus an empty state.
export default function HistoryList({ items }: { items: ScanHistoryItem[] }) {
  const { t, locale } = useI18n();
  if (items.length === 0) {
    return (
      <div>
        <p>{t.history.empty}</p>
        <p>
          <Link className="btn btn-primary" href="/">
            {t.history.checkSomething}
          </Link>
        </p>
      </div>
    );
  }
  return (
    <ul className="history-list">
      {items.map((item) => {
        const info = verdictInfo(item.verdict, t);
        return (
          <li key={item.id} className="history-row">
            <Link
              href={`/scan/${encodeURIComponent(item.id)}`}
              className="history-link"
            >
              <span className="history-type">
                {codeLabel(t.scanTypes, item.type)}
              </span>{" "}
              <span className={`history-verdict ${info.className}`}>
                {info.title}
              </span>
              <span className="history-meta">
                {t.history.score(item.risk_score)} ·{" "}
                {formatDateTime(item.created_at, locale)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
