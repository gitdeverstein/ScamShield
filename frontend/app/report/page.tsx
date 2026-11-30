"use client";

import ReportForm from "@/components/ReportForm";
import { useI18n } from "@/lib/i18n";

export default function ReportPage() {
  const { t } = useI18n();
  return (
    <div>
      <h1>{t.report.title}</h1>
      <p className="lede">{t.report.lede}</p>
      <ReportForm />
    </div>
  );
}
