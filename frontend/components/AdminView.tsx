"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  ApiError,
  approveReport,
  listAdminReports,
  rejectReport,
  type AdminReportOut,
} from "@/lib/api";
import { defangUrl } from "@/lib/defang";
import { useI18n } from "@/lib/i18n";
import {
  codeLabel,
  errorMessage,
  formatDateTime,
  message,
  type Message,
} from "@/lib/i18n/format";

const PAGE_SIZE = 20;

// One pending report. Content and target are plain text only, so any
// HTML typed by a reporter shows as literal text, never as markup.
function ReportCard({
  report,
  busy,
  confirming,
  onAsk,
  onCancel,
  onConfirm,
}: {
  report: AdminReportOut;
  busy: boolean;
  confirming: "approve" | "reject" | null;
  onAsk: (action: "approve" | "reject") => void;
  onCancel: () => void;
  onConfirm: (action: "approve" | "reject") => void;
}) {
  const { t, locale } = useI18n();
  return (
    <li className="key-row">
      <p className="key-meta">
        <strong>{t.admin.typeLabel}</strong>{" "}
        {codeLabel(t.scamTypes, report.scam_type)} ·{" "}
        {formatDateTime(report.created_at, locale)}
      </p>
      <p className="report-content">{report.content}</p>
      {report.reported_value && (
        <p className="key-meta">
          <strong>
            {t.admin.targetLabel(
              codeLabel(t.targetTypes, report.reported_value_type ?? "link")
            )}
          </strong>{" "}
          <span className="defanged">{defangUrl(report.reported_value)}</span>
        </p>
      )}
      {confirming === null ? (
        <p className="key-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onAsk("approve")}
          >
            {t.admin.approve}
          </button>{" "}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onAsk("reject")}
          >
            {t.admin.reject}
          </button>
        </p>
      ) : (
        <p className="key-actions">
          <span>
            {confirming === "approve"
              ? t.admin.confirmApprove
              : t.admin.confirmReject}{" "}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => onConfirm(confirming)}
          >
            {busy
              ? t.admin.working
              : confirming === "approve"
                ? t.admin.yesApprove
                : t.admin.yesReject}
          </button>{" "}
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={onCancel}
          >
            {t.common.cancel}
          </button>
        </p>
      )}
    </li>
  );
}

// Reports hold user text, codes and dates only, so a language switch
// re-renders them without asking the server again.
function AdminInner() {
  const { t } = useI18n();
  const [items, setItems] = useState<AdminReportOut[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Message | null>(null);
  const [confirming, setConfirming] = useState<{
    id: string;
    action: "approve" | "reject";
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const batch = await listAdminReports("pending", PAGE_SIZE, 0);
        if (cancelled) {
          return;
        }
        setItems(batch);
        setOffset(batch.length);
        setHasMore(batch.length === PAGE_SIZE);
      } catch (e) {
        if (!cancelled) {
          setError(errorMessage(e, (d) => d.admin.loadError));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadMore() {
    setLoadingMore(true);
    setError(null);
    try {
      const batch = await listAdminReports("pending", PAGE_SIZE, offset);
      setItems((prev) => [...prev, ...batch]);
      setOffset(offset + batch.length);
      setHasMore(batch.length === PAGE_SIZE);
    } catch (e) {
      setError(errorMessage(e, (d) => d.admin.loadMoreError));
    } finally {
      setLoadingMore(false);
    }
  }

  async function doReview(id: string, action: "approve" | "reject") {
    setBusyId(id);
    setError(null);
    try {
      if (action === "approve") {
        await approveReport(id);
      } else {
        await rejectReport(id);
      }
      // Remove the reviewed item from the pending list.
      setItems((prev) => prev.filter((r) => r.id !== id));
      setConfirming(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        // Someone else reviewed it first: drop it locally with a note.
        setItems((prev) => prev.filter((r) => r.id !== id));
        setConfirming(null);
        setError(message((d) => d.admin.alreadyReviewedRemoved));
      } else {
        setError(errorMessage(e, (d) => d.admin.reviewError));
      }
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div>
        <h1>{t.admin.title}</h1>
        <p role="status">{t.admin.loading}</p>
      </div>
    );
  }

  return (
    <div>
      <h1>{t.admin.title}</h1>
      <p className="lede">{t.admin.lede}</p>
      {error !== null && (
        <p className="form-error" role="alert" aria-live="assertive">
          {error.render(t)}
        </p>
      )}
      {items.length === 0 ? (
        <p>{t.admin.empty}</p>
      ) : (
        <>
          <ul className="key-list">
            {items.map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                busy={busyId === r.id}
                confirming={confirming?.id === r.id ? confirming.action : null}
                onAsk={(action) => setConfirming({ id: r.id, action })}
                onCancel={() => setConfirming(null)}
                onConfirm={(action) => void doReview(r.id, action)}
              />
            ))}
          </ul>
          {hasMore && (
            <p>
              <button
                type="button"
                className="btn btn-primary"
                disabled={loadingMore}
                aria-busy={loadingMore}
                onClick={() => void loadMore()}
              >
                {loadingMore ? t.common.loading : t.common.loadMore}
              </button>
            </p>
          )}
        </>
      )}
    </div>
  );
}

// Only admins may see the queue. Others get a 403-style message.
// (The real protection lives on the backend; this is just convenience.)
export default function AdminView() {
  const { user, loading } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return <p role="status">{t.admin.loadingShort}</p>;
  }
  if (user === null || user.role !== "admin") {
    return (
      <div>
        <h1>{t.admin.notAllowedTitle}</h1>
        <p className="form-error" role="alert">
          ⛔ {t.admin.notAllowedText}
        </p>
      </div>
    );
  }
  return <AdminInner />;
}
