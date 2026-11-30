"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function NotFoundView() {
  const { t } = useI18n();
  return (
    <div>
      <h1>{t.notFound.title}</h1>
      <p className="lede">{t.notFound.text}</p>
      <p>
        <Link className="btn btn-primary" href="/">
          {t.notFound.home}
        </Link>
      </p>
    </div>
  );
}
