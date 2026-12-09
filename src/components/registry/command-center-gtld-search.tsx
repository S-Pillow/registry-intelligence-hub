"use client";

import Link from "next/link";
import { FormEvent, useId, useMemo, useState } from "react";
import {
  searchExactGtld,
  type GtldExactSearchResult,
} from "@/lib/gtld-exact-search";
import { withBasePath } from "@/lib/hub-paths";
import type { RegistryMarketOverviewModel } from "@/lib/market-baseline-ui";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";

function navigateToHubPath(href: string) {
  if (typeof window === "undefined") return;
  window.location.assign(withBasePath(href));
}

export function CommandCenterGtldSearch({
  document,
  marketOverview,
  proposedCatalogAvailable = true,
}: {
  document: RegistryApplicationsDocumentV2 | null;
  marketOverview?: RegistryMarketOverviewModel | null;
  proposedCatalogAvailable?: boolean;
}) {
  const inputId = useId();
  const statusId = useId();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState<GtldExactSearchResult | null>(null);

  const liveHint = useMemo(() => {
    if (!query.trim()) return null;
    return searchExactGtld({
      query,
      document,
      marketOverview,
      proposedCatalogAvailable,
    });
  }, [query, document, marketOverview, proposedCatalogAvailable]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = searchExactGtld({
      query,
      document,
      marketOverview,
      proposedCatalogAvailable,
    });
    setSubmitted(result);

    if (result.status === "match" && result.hits.length === 1) {
      navigateToHubPath(result.hits[0].href);
    }
  }

  const display = submitted ?? (query.trim() ? liveHint : null);

  return (
    <div className="rih-obs-search space-y-3" data-testid="cc-obs-gtld-search">
      <form onSubmit={onSubmit} className="space-y-2" role="search">
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#9ef0d2]/90"
        >
          Exact gTLD lookup
        </label>
        <div className="rih-obs-search__row">
          <input
            id={inputId}
            name="gtld"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSubmitted(null);
            }}
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. hub or .app"
            aria-describedby={statusId}
            className="rih-obs-search__input rounded-lg border border-white/20 bg-white/10 px-3 text-base text-white placeholder:text-white/45 outline-none ring-offset-0 focus-visible:ring-2 focus-visible:ring-[#9ef0d2] sm:text-sm"
            data-testid="cc-obs-gtld-input"
          />
          <button
            type="submit"
            className="rih-obs-search__submit rounded-lg bg-[#9ef0d2] px-4 text-sm font-semibold text-[#07141f] hover:bg-[#b7f6df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ef0d2]"
            data-testid="cc-obs-gtld-submit"
          >
            Look up
          </button>
        </div>
      </form>

      <div
        id={statusId}
        role="status"
        aria-live="polite"
        className="min-h-[1.5rem] text-sm text-[#d7ebe4]"
        data-testid="cc-obs-gtld-status"
        data-search-status={display?.status ?? "idle"}
      >
        {!display || display.status === "empty-query" ? (
          <span className="text-white/55">
            Exact match across published 2026 strings and the Registry Market catalog.
          </span>
        ) : null}

        {display?.status === "match" ? (
          <div className="space-y-2" data-testid="cc-obs-gtld-match">
            {display.hits.length === 1 ? (
              <p>
                Exact match for <strong>.{display.normalizedLabel}</strong>
                {display.hits[0].kind === "proposed"
                  ? " in the 2026 application catalog. "
                  : " in the Registry Market catalog. "}
                <Link
                  href={display.hits[0].href}
                  className="font-semibold text-[#9ef0d2] underline-offset-2 hover:underline"
                  data-testid={`cc-obs-gtld-hit-${display.hits[0].kind}`}
                >
                  Open research context
                </Link>
              </p>
            ) : (
              <>
                <p>
                  <strong>.{display.normalizedLabel}</strong> appears in both catalogs. Choose a
                  research context:
                </p>
                <ul className="flex flex-wrap gap-2" data-testid="cc-obs-gtld-choice">
                  {display.hits.map((hit) => (
                    <li key={hit.kind}>
                      <Link
                        href={hit.href}
                        className="inline-flex rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-semibold text-[#9ef0d2] hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ef0d2]"
                        data-testid={`cc-obs-gtld-hit-${hit.kind}`}
                      >
                        {hit.kind === "proposed"
                          ? "2026 proposed applications"
                          : "Existing Registry Market"}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : null}

        {display?.status === "absent" ? (
          <p data-testid="cc-obs-gtld-absent">{display.message}</p>
        ) : null}

        {display?.status === "catalog-unavailable" ? (
          <p data-testid="cc-obs-gtld-unavailable">{display.message}</p>
        ) : null}
      </div>
    </div>
  );
}
