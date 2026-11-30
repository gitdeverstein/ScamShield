// Browser-side checks for QR image uploads. The backend re-checks
// everything; this only saves the user a wasted upload.

import { en } from "@/lib/i18n/en";
import type { QrFileProblem } from "@/lib/i18n/types";

export const QR_MAX_BYTES = 5 * 1024 * 1024; // 5 MB, same as the backend

export const QR_ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];

const QR_ACCEPTED_EXTENSIONS = /\.(png|jpe?g|webp)$/i;

// Returns what is wrong with the file, or null when it looks fine.
export function qrFileProblem(file: File): QrFileProblem | null {
  // Some browsers leave file.type empty; fall back to the extension.
  const typeOk =
    QR_ACCEPTED_TYPES.includes(file.type) ||
    QR_ACCEPTED_EXTENSIONS.test(file.name);
  if (!typeOk) {
    return "type";
  }
  if (file.size === 0) {
    return "empty";
  }
  if (file.size > QR_MAX_BYTES) {
    return "tooLarge";
  }
  return null;
}

// The same check as a ready-to-read message (English unless told otherwise).
export function validateQrFile(
  file: File,
  messages: Record<QrFileProblem, string> = en.qr.problems
): string | null {
  const problem = qrFileProblem(file);
  return problem === null ? null : messages[problem];
}
