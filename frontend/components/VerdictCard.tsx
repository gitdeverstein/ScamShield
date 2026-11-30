"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { en } from "@/lib/i18n/en";
import { useI18n } from "@/lib/i18n";
import type { Dictionary, Verdict } from "@/lib/i18n/types";

// Each verdict has its own drawn mark, so it never relies on colour alone.
const CARD_STYLE: Record<Verdict, { mark: string; className: string }> = {
  safe: { mark: "M4 13.5l5 5L20 6", className: "verdict-safe" },
  suspicious: {
    mark: "M12 3L2.5 20.5h19L12 3zM12 10v4.5M12 17.6v.1",
    className: "verdict-suspicious",
  },
  dangerous: { mark: "M5 5l14 14M19 5L5 19", className: "verdict-dangerous" },
  // The link could not be opened: neither reassuring nor accusing.
  unknown: {
    mark: "M8 8.5a4 4 0 1 1 5.6 3.7c-1.1.5-1.6 1.2-1.6 2.5v.8M12 19.6v.1",
    className: "verdict-unknown",
  },
};

function isVerdict(value: string): value is Verdict {
  return Object.hasOwn(CARD_STYLE, value);
}

function cardFor(verdict: string, t: Dictionary) {
  return isVerdict(verdict)
    ? { ...CARD_STYLE[verdict], title: t.verdicts[verdict] }
    : { ...CARD_STYLE.unknown, title: t.unknownVerdict };
}

// Shared text + styling hook so history rows say the same words as the card.
export function verdictInfo(
  verdict: string,
  t: Dictionary = en
): { title: string; className: string } {
  const card = cardFor(verdict, t);
  return { title: card.title, className: card.className };
}

export default function VerdictCard({
  verdict,
  riskScore,
}: {
  verdict: string;
  riskScore: number;
}) {
  const { t } = useI18n();
  const card = cardFor(verdict, t);
  const score = Math.max(0, Math.min(100, riskScore));
  const wordsRef = useRef<HTMLSpanElement>(null);
  // Width of the longest line of the verdict; null until measured.
  const [strokeWidth, setStrokeWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    function measure() {
      const lines = Array.from(wordsRef.current?.getClientRects() ?? []);
      const widest = Math.max(0, ...lines.map((line) => line.width));
      setStrokeWidth(widest > 0 ? Math.ceil(widest) : null);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [card.title]);
  return (
    <section
      className={`verdict-card ${card.className}`}
      aria-label={t.verdictCard.label(card.title)}
    >
      <p className="verdict-title" role="status">
        <span aria-hidden="true" className="verdict-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
          >
            <path d={card.mark} />
          </svg>
        </span>
        <span ref={wordsRef}>{card.title}</span>
      </p>
      <svg
        className="verdict-stroke"
        style={strokeWidth === null ? undefined : { width: strokeWidth }}
        viewBox="0 0 320 14"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3 9C70 4 150 3 214 6s80 3 103-2" />
      </svg>
      {/* A low score for an unopened link would read as reassurance. */}
      {verdict !== "unknown" && (
        <>
          <p className="verdict-score-text">
            {t.verdictCard.scoreText(score)}
          </p>
          <div
            className="score-bar"
            role="progressbar"
            aria-label={t.verdictCard.scoreLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={score}
            aria-valuetext={t.verdictCard.scoreValueText(card.title, score)}
          >
            <div className="score-fill" style={{ width: `${score}%` }} />
          </div>
        </>
      )}
    </section>
  );
}
