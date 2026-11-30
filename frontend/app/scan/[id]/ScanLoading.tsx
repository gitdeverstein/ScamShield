"use client";

import { useI18n } from "@/lib/i18n";

export default function ScanLoading() {
  const { t } = useI18n();
  return (
    <div>
      <h1>{t.scan.loadingTitle}</h1>
      <p role="status">{t.scan.loadingText}</p>
    </div>
  );
}
