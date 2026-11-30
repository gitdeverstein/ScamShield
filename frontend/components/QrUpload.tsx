"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { postScanQr } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { errorMessage, message, type Message } from "@/lib/i18n/format";
import { qrFileProblem } from "@/lib/qrfile";

// QR image picker: file input plus drag and drop, with a small preview.
export default function QrUpload() {
  const router = useRouter();
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Holds the live preview URL so it can be revoked on replace/unmount.
  const urlRef = useRef<string | null>(null);

  // Revoke the preview URL on unmount; it is temporary by design.
  useEffect(() => {
    const ref = urlRef;
    return () => {
      if (ref.current !== null) {
        URL.revokeObjectURL(ref.current);
      }
    };
  }, []);

  function pick(chosen: File | undefined) {
    if (!chosen) {
      return;
    }
    const problem = qrFileProblem(chosen);
    if (problem !== null) {
      setError(message((d) => d.qr.problems[problem]));
      return;
    }
    setError(null);
    if (urlRef.current !== null) {
      URL.revokeObjectURL(urlRef.current);
    }
    urlRef.current = URL.createObjectURL(chosen);
    setPreview(urlRef.current);
    setFile(chosen);
  }

  async function upload() {
    if (file === null) {
      setError(message((d) => d.qr.chooseFirst));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const result = await postScanQr(file);
      router.push(`/scan/${encodeURIComponent(result.scan_id)}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="check-form">
      <div
        className={dragOver ? "dropzone dropzone-active" : "dropzone"}
        role="button"
        tabIndex={0}
        aria-label={t.qr.dropLabel}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          pick(e.dataTransfer.files?.[0]);
        }}
      >
        <p>{t.qr.dropText}</p>
        <p className="char-count">{t.qr.formats}</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label={t.qr.fileLabel}
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {preview !== null && file !== null && (
        <div>
          <p className="char-count">{t.qr.chosenFile(file.name)}</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- blob: preview URL, next/image cannot optimize it */}
          <img src={preview} alt={t.qr.previewAlt} className="qr-preview" />
        </div>
      )}

      {error !== null && (
        <p className="form-error" role="alert">
          {error.render(t)}
        </p>
      )}

      <button
        type="button"
        className="btn btn-primary"
        disabled={busy || file === null}
        aria-busy={busy}
        onClick={() => void upload()}
      >
        {busy ? t.common.checking : t.qr.submit}
      </button>
    </div>
  );
}
