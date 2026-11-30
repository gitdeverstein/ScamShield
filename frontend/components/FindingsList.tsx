"use client";

import type { Finding } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

// Plain-text list of findings. React escapes text children by default,
// so explanations are always shown literally and never run as code.
// Explanations come from the server already in the selected language.
export default function FindingsList({
  findings,
  examined = true,
}: {
  findings: Finding[];
  // False when the page behind the link could not be opened.
  examined?: boolean;
}) {
  const { t } = useI18n();
  const ruleLabels: Record<string, string> = t.ruleCodes;
  if (findings.length === 0) {
    // "Nothing found" would reassure about a page nobody has looked at.
    return <p>{examined ? t.findings.none : t.findings.notExamined}</p>;
  }
  return (
    <div>
      <ul className="findings-list">
        {findings.map((f) => (
          <li key={f.rule_code}>
            <p>{f.explanation}</p>
          </li>
        ))}
      </ul>
      <details className="details-box">
        <summary>{t.findings.technical}</summary>
        <ul>
          {findings.map((f) => (
            <li key={f.rule_code}>
              {t.findings.technicalLine(
                Object.hasOwn(ruleLabels, f.rule_code)
                  ? ruleLabels[f.rule_code]
                  : null,
                f.rule_code,
                f.severity
              )}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
