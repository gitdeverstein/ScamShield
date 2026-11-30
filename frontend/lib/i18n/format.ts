// Small display helpers shared by several screens.

import { ApiError } from "@/lib/api";
import type { Dictionary } from "./types";

// A message kept in component state. It is turned into text while
// rendering, so it follows a language switch.
export interface Message {
  render: (t: Dictionary) => string;
}

export function message(render: (t: Dictionary) => string): Message {
  return { render };
}

export function apiErrorText(t: Dictionary, error: ApiError): string {
  return error.code === "rateLimited"
    ? t.errors.rateLimited(error.retryAfterSeconds)
    : t.errors[error.code];
}

export function errorMessage(
  error: unknown,
  fallback: (t: Dictionary) => string = (t) => t.common.genericError
): Message {
  return error instanceof ApiError
    ? message((t) => apiErrorText(t, error))
    : message(fallback);
}

// Translate an API code; unknown codes are shown as they are.
export function codeLabel(
  labels: Record<string, string>,
  code: string
): string {
  return Object.hasOwn(labels, code) ? labels[code] : code;
}

export function formatDateTime(iso: string, locale: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(locale);
}

export function formatDate(iso: string, locale: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(locale);
}

// A calendar day ("2026-10-12") must not shift with the time zone.
export function formatDay(day: string, locale: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? day
    : d.toLocaleDateString(locale, { timeZone: "UTC" });
}
