"use client";

import { useEffect, useRef, useState } from "react";
import { getTrending, searchCampaigns, type CampaignOut } from "@/lib/api";
import { defangUrl } from "@/lib/defang";
import { useI18n } from "@/lib/i18n";
import {
  codeLabel,
  errorMessage,
  formatDate,
  type Message,
} from "@/lib/i18n/format";

// Small card for one campaign. Sample targets are plain defanged text,
// never links, and user text is rendered as-is (React escapes HTML).
// The title is written by the server in the selected language.
function CampaignCard({ item }: { item: CampaignOut }) {
  const { t, locale } = useI18n();
  return (
    <li className="campaign-row">
      <h3 className="campaign-title">{item.title}</h3>
      <p className="campaign-meta">
        <span className="campaign-type">
          {t.trending.type(codeLabel(t.scamTypes, item.scam_type))}
        </span>{" "}
        <span className="campaign-count">
          {t.trending.reports(item.report_count)}
        </span>{" "}
        <span className="campaign-seen">
          {t.trending.lastSeen(formatDate(item.last_seen, locale))}
        </span>
      </p>
      {item.sample_targets.length > 0 ? (
        <ul
          className="campaign-samples"
          aria-label={t.trending.samplesLabel}
        >
          {item.sample_targets.map((target) => (
            <li key={target} className="defanged">
              {defangUrl(target)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="char-count">{t.trending.noSample}</p>
      )}
    </li>
  );
}

export function CampaignList({ items }: { items: CampaignOut[] }) {
  const { t } = useI18n();
  if (items.length === 0) {
    return <p>{t.trending.empty}</p>;
  }
  return (
    <ul className="campaign-list">
      {items.map((c) => (
        <CampaignCard key={`${c.title}-${c.last_seen}`} item={c} />
      ))}
    </ul>
  );
}

// Trending + search. Search waits 400 ms after typing stops and only
// calls the API when the query has 3 or more characters. Both lists are
// fetched again after a language switch (titles come from the server).
export default function TrendingView() {
  const { lang, ready, t } = useI18n();
  const [trending, setTrending] = useState<CampaignOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<Message | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CampaignOut[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<Message | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasTrending = useRef(false);

  useEffect(() => {
    if (!ready) {
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        const data = await getTrending();
        if (!cancelled) {
          hasTrending.current = true;
          setTrending(data);
          setLoadError(null);
        }
      } catch (e) {
        // A failed refresh keeps the list that is already on screen.
        if (!cancelled && !hasTrending.current) {
          setLoadError(errorMessage(e));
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
  }, [lang, ready]);

  // Search box handler: short queries (< 3 chars) clear results right away
  // and never hit the network. Longer queries mark searching=true; the
  // effect below only schedules the debounced network call.
  function handleQueryChange(value: string) {
    setQuery(value);
    const q = value.trim();
    if (q.length < 3) {
      if (timer.current !== null) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      setResults(null);
      setSearching(false);
      setSearchError(null);
    } else {
      setSearching(true);
    }
  }

  // Debounced search; only runs for queries with 3+ characters.
  // State updates happen in the timeout/async callbacks, not in the body.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3 || !ready) {
      return;
    }
    // An answer that arrives after a newer request is ignored.
    let cancelled = false;
    if (timer.current !== null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      void (async () => {
        try {
          const data = await searchCampaigns(q);
          if (!cancelled) {
            setResults(data);
            setSearchError(null);
          }
        } catch (e) {
          if (!cancelled) {
            setSearchError(errorMessage(e));
            setResults([]);
          }
        } finally {
          if (!cancelled) {
            setSearching(false);
          }
        }
      })();
    }, 400);
    return () => {
      cancelled = true;
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    };
  }, [query, lang, ready]);

  const showingSearch = query.trim().length >= 3;

  return (
    <div>
      <h1>{t.trending.title}</h1>
      <p className="lede">{t.trending.lede}</p>

      {loading ? (
        <p role="status">{t.trending.loading}</p>
      ) : loadError !== null ? (
        <p className="form-error" role="alert" aria-live="assertive">
          {loadError.render(t)}
        </p>
      ) : (
        <section aria-label={t.trending.title}>
          <h2>{t.trending.weekTitle}</h2>
          <CampaignList items={trending} />
        </section>
      )}

      <section aria-label={t.trending.searchTitle}>
        <h2>{t.trending.searchTitle}</h2>
        <label className="field-label" htmlFor="trending-search">
          {t.trending.searchLabel}
        </label>
        <input
          id="trending-search"
          className="text-input auth-input"
          type="search"
          placeholder={t.trending.searchPlaceholder}
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          aria-describedby="search-hint"
          autoComplete="off"
        />
        <p id="search-hint" className="char-count" aria-live="polite">
          {query.trim().length < 3
            ? t.trending.searchHint
            : searching
              ? t.trending.searching
              : results !== null
                ? t.trending.results(results.length)
                : ""}
        </p>
        {searchError !== null && (
          <p className="form-error" role="alert" aria-live="assertive">
            {searchError.render(t)}
          </p>
        )}
        {showingSearch &&
          !searching &&
          searchError === null &&
          results !== null && <CampaignList items={results} />}
      </section>
    </div>
  );
}
