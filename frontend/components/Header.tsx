"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import BrandMark from "@/components/BrandMark";
import LanguageSwitch from "@/components/LanguageSwitch";
import ThemeSwitch from "@/components/ThemeSwitch";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export default function Header() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  async function onLogout() {
    await logout();
    setOpen(false);
    router.push("/");
  }

  function close() {
    setOpen(false);
  }

  const isAdmin = user !== null && user.role === "admin";
  const loggedIn = user !== null;

  return (
    <header className="site-header">
      <nav className="nav" aria-label={t.header.navLabel}>
        <Link href="/" className="brand" onClick={close}>
          <BrandMark />
          Hamarino
        </Link>
        <LanguageSwitch />
        <ThemeSwitch />
        <button
          type="button"
          className="btn btn-ghost nav-toggle"
          aria-expanded={open}
          aria-controls="main-menu"
          aria-label={open ? t.header.closeMenu : t.header.openMenu}
          onClick={() => setOpen((o) => !o)}
        >
          {/* Drawn icon: four controls must fit on a 360px phone. */}
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"}
            />
          </svg>
        </button>
        <ul
          id="main-menu"
          className={open ? "nav-links nav-open" : "nav-links"}
        >
          <li>
            <Link href="/" onClick={close}>
              {t.header.check}
            </Link>
          </li>
          <li>
            <Link href="/trending" onClick={close}>
              {t.header.trending}
            </Link>
          </li>
          <li>
            <Link href="/report" onClick={close}>
              {t.header.report}
            </Link>
          </li>
          {loggedIn && (
            <li>
              <Link href="/history" onClick={close}>
                {t.header.history}
              </Link>
            </li>
          )}
          {loggedIn && (
            <li>
              <Link href="/dashboard/keys" onClick={close}>
                {t.header.apiKeys}
              </Link>
            </li>
          )}
          {isAdmin && (
            <li>
              <Link href="/admin" onClick={close}>
                {t.header.admin}
              </Link>
            </li>
          )}
          <li>
            {loading ? null : loggedIn && user !== null ? (
              <span className="user-chip">
                <span className="user-email">{user.email}</span>{" "}
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => void onLogout()}
                >
                  {t.header.logout}
                </button>
              </span>
            ) : (
              <Link href="/login" onClick={close}>
                {t.header.login}
              </Link>
            )}
          </li>
        </ul>
      </nav>
    </header>
  );
}
