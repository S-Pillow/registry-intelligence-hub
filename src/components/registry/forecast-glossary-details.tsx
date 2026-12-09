"use client";

import { FORECAST_PURITY_PROFILES_V1 } from "@/lib/forecast-adjusted-demand-purity";

const TERMS: Array<{ id: string; term: string; body: string }> = [
  {
    id: "raw-matches",
    term: "Raw matches",
    body: "Observed domain names ending in the proposed string’s letters in the ActiveDNS panel. Includes potentially accidental or unrelated matches.",
  },
  {
    id: "assumed-purity",
    term: "Assumed purity",
    body: "The assumed share of matches treated as relevant to possible demand. It is a planning assumption, not an individually measured relevance rate.",
  },
  {
    id: "general-unreviewed",
    term: "General / unreviewed",
    body: "Default assumed-purity profile when a string is not on the morphological watchlist. Default does not mean verified match quality.",
  },
  {
    id: "morphological-risk",
    term: "Morphological risk",
    body: "Ordinary words can contain the same ending and inflate apparent demand. Watchlisted endings use a more cautious assumed-purity band.",
  },
  {
    id: "adjusted-demand",
    term: "Adjusted demand",
    body: "Observed matches multiplied by the assumed relevance share. Still not registrations.",
  },
  {
    id: "shelf-multipliers",
    term: "Shelf multipliers",
    body: "External planning factors from the Toyroom shelf-class reference for ordinary registrar distribution. Not measured conversion rates.",
  },
  {
    id: "dum",
    term: "DUM",
    body: "Domains under management — the experimental four-year registration scenario output of the Adjusted V2 model.",
  },
];

/**
 * Concise visible glossary with expandable technical detail and morphological watchlist.
 */
export function ForecastGlossaryDetails({
  morphologicalRiskCount,
}: {
  morphologicalRiskCount: number;
}) {
  const watchlist = FORECAST_PURITY_PROFILES_V1.morphologicalRiskWatchlist;
  const derivedCount = watchlist.length;

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white px-5 py-6 sm:px-7"
      data-testid="forecast-glossary"
      aria-labelledby="forecast-glossary-heading"
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#006a56]">
        Reading the model
      </p>
      <h2
        id="forecast-glossary-heading"
        className="mt-1 font-[family-name:var(--font-forecast-display)] text-2xl font-semibold text-slate-950"
      >
        Terms used in this Forecast
      </h2>
      <p className="mt-2 max-w-3xl text-sm text-slate-600">
        Technical language is defined at the point of use. Expand any term for the fuller planning
        definition without leaving the page.
      </p>

      <div className="mt-5 space-y-2">
        {TERMS.map((item) => (
          <details
            key={item.id}
            className="group rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 open:bg-white"
            data-testid={`forecast-glossary-${item.id}`}
          >
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:content-none [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                <span className="text-[#007d65] transition group-open:rotate-90" aria-hidden>
                  ▸
                </span>
                {item.term}
              </span>
            </summary>
            <p className="mt-2 pl-6 text-sm leading-6 text-slate-700">{item.body}</p>
          </details>
        ))}
      </div>

      <details
        className="mt-5 rounded-lg border border-amber-300/80 bg-amber-50/60 px-4 py-3"
        data-testid="forecast-morph-watchlist"
      >
        <summary className="cursor-pointer text-sm font-semibold text-amber-950">
          Morphological caution — {morphologicalRiskCount || derivedCount} higher-risk endings
        </summary>
        <p className="mt-2 text-sm text-amber-950/90">
          These endings can appear inside ordinary English (and other) words, so raw match counts
          can exaggerate demand. The model applies a more cautious assumed-purity band. The list is
          non-exhaustive; unflagged strings are not verified pure.
        </p>
        <ul className="mt-3 flex flex-wrap gap-2" data-testid="forecast-morph-watchlist-items">
          {watchlist.map((entry) => (
            <li
              key={entry.stringLabel}
              className="rounded-md bg-white px-2 py-1 font-mono text-xs font-semibold text-amber-950"
              title={entry.reason}
            >
              .{entry.stringLabel}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-amber-900/80">
          Count derived from the accepted purity-profiles watchlist ({derivedCount}).
        </p>
      </details>
    </section>
  );
}
