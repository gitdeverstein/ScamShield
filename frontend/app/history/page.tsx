"use client";

import { useEffect, useState } from "react";
import HistoryList from "@/components/HistoryList";
import RequireAuth from "@/components/RequireAuth";
import { getHistory, type ScanHistoryItem } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { errorMessage, type Message } from "@/lib/i18n/format";

const PAGE_SIZE = 20;

// History rows hold only codes, numbers and dates, so a language switch
// re-renders them without asking the server again.
function HistoryInner() {
  const { t } = useI18n();
  const [items, setItems] = useState<ScanHistoryItem[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Message | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function initial() {
      try {
        const batch = await getHistory(PAGE_SIZE, 0);
        if (cancelled) {
          return;
        }
        setItems(batch);
        setOffset(batch.length);
        setHasMore(batch.length === PAGE_SIZE);
      } catch (e) {
        if (!cancelled) {
          setError(errorMessage(e));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void initial();
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const batch = await getHistory(PAGE_SIZE, offset);
      setItems((prev) => [...prev, ...batch]);
      setOffset(offset + batch.length);
      setHasMore(batch.length === PAGE_SIZE);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }

  if (loading) {
    return (
      <div>
        <h1>{t.history.title}</h1>
        <p role="status">{t.history.loading}</p>
      </div>
    );
  }

  return (
    <div>
      <h1>{t.history.title}</h1>
      {error !== null && (
        <p className="form-error" role="alert">
          {error.render(t)}
        </p>
      )}
      <HistoryList items={items} />
      {hasMore && items.length > 0 && (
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
    </div>
  );
}

export default function HistoryPage() {
  return (
    <RequireAuth>
      <HistoryInner />
    </RequireAuth>
  );
}
