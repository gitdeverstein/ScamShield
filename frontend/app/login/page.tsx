"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export default function LoginPage() {
  const { refresh } = useAuth();
  const router = useRouter();
  const { t } = useI18n();

  return (
    <div>
      <h1>{t.common.logIn}</h1>
      <p className="lede">{t.auth.loginLede}</p>
      <AuthForm
        mode="login"
        onAuth={() => {
          // Session cookie is set; load the profile, then go home.
          void refresh().then(() => router.push("/"));
        }}
      />
      <p className="privacy-note">
        {t.auth.noAccount} <Link href="/register">{t.common.register}</Link>.
      </p>
    </div>
  );
}
