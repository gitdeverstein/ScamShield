"use client";

import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { useI18n } from "@/lib/i18n";

export default function RegisterPage() {
  const { t } = useI18n();
  return (
    <div>
      <h1>{t.auth.registerTitle}</h1>
      <p className="lede">{t.auth.registerLede}</p>
      <AuthForm mode="register" />
      <p className="privacy-note">
        {t.auth.haveAccount} <Link href="/login">{t.common.logIn}</Link>.
      </p>
    </div>
  );
}
