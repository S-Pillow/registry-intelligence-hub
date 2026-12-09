"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { HubStandaloneChrome } from "@/components/registry/hub-standalone-chrome";
import type { ForecastAdjustedV2CatalogView } from "@/lib/forecast-adjusted-demand-v2";
import {
  FORECAST_LOCAL_PREVIEW_PAGE_SIZE,
  filterForecastPreviewRows,
  paginateForecastPreviewRows,
  sortForecastPreviewRows,
  type ForecastLocalPreviewRowView,
  type ForecastLocalPreviewSortDir,
  type ForecastLocalPreviewSortKey,
} from "@/lib/forecast-local-preview";
import {
  forecastAdjustedV2DetailHref,
  forecastDetailHref,
  forecastLegacyOverviewHref,
  forecastOverviewHref,
} from "@/lib/forecast-routes";
import {
  FORECAST_REAL_DATA_V2_SOURCE_COVERAGE_DISCLOSURE,
  isDecemberRealDataV2Evidence,
} from "@/lib/forecast-real-data-v2-release";
import { formatForecastSnapshotDateLabel } from "@/components/registry/forecast-methodology-disclosure";

function formatCount(value: number | null | undefined): string {
  if (value == null) return "—";
  return value.toLocaleString("en-US");
}

function toTableRows(catalog: ForecastAdjustedV2CatalogView): ForecastLocalPreviewRowView[] {
  return catalog.strings.map((row) => ({
    stringLabel: row.stringLabel,
    extension: row.extension,
    measuredDomainCount: row.measuredDomainCount,
    conservative: row.estimatedDum?.low ?? null,
    expected: row.estimatedDum?.middle ?? null,
    optimistic: row.estimatedDum?.high ?? null,
    conversionStatus:
      row.status === "excluded_brand"
        ? "conversion_not_recommended"
        : row.status === "demand_unavailable"
          ? "demand_unavailable"
          : row.status === "estimated"
            ? "estimated"
            : "conversion_not_recommended",
    statusNote: [
      row.purityProfileLabel,
      row.morphologicalRisk ? "Morphological risk" : null,
      row.confirmedClosedBrand ? "Brand" : null,
      row.contested ? "Contested" : null,
    ]
      .filter(Boolean)
      .join(" · "),
    brandDesignationObserved: row.confirmedClosedBrand,
    contested: row.contested,
    origins: null,
    fromKnownExcluded: null,
    fromNormalizedApplication: null,
    sourceDetail: row.statusNote,
  }));
}

export function ForecastAdjustedV2OverviewContent({
  catalog,
  presentation = "preview",
}: {
  catalog: ForecastAdjustedV2CatalogView;
  /** preview = development gate; public = primary Forecast activation. */
  presentation?: "preview" | "public";
}) {
  const isPublic = presentation === "public";
  const showDecemberCoverage = isDecemberRealDataV2Evidence({
    snapshotDate: catalog.snapshotDate,
    measuredDemandSourceId: catalog.measuredDemandSourceId,
  });
  const detailHrefFor = isPublic ? forecastDetailHref : forecastAdjustedV2DetailHref;
  const byLabel = useMemo(
    () => new Map(catalog.strings.map((row) => [row.stringLabel, row] as const)),
    [catalog.strings],
  );
  const baseRows = useMemo(() => toTableRows(catalog), [catalog]);
  const [query, setQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<"all" | "morphological" | "general">("all");
  const [sortKey, setSortKey] = useState<ForecastLocalPreviewSortKey>("expected");
  const [sortDir, setSortDir] = useState<ForecastLocalPreviewSortDir>("desc");
  const [page, setPage] = useState(1);

  const riskFiltered = useMemo(() => {
    if (riskFilter === "all") return baseRows;
    return baseRows.filter((row) => {
      const source = byLabel.get(row.stringLabel);
      if (!source) return false;
      return riskFilter === "morphological"
        ? source.morphologicalRisk
        : !source.morphologicalRisk;
    });
  }, [baseRows, byLabel, riskFilter]);

  const filtered = useMemo(
    () =>
      sortForecastPreviewRows(
        filterForecastPreviewRows(riskFiltered, query),
        sortKey,
        sortDir,
      ),
    [riskFiltered, query, sortKey, sortDir],
  );
  const paged = useMemo(
    () => paginateForecastPreviewRows(filtered, page, FORECAST_LOCAL_PREVIEW_PAGE_SIZE),
    [filtered, page],
  );

  function toggleSort(next: ForecastLocalPreviewSortKey) {
    if (sortKey === next) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(next);
      setSortDir(next === "extension" ? "asc" : "desc");
    }
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#f4f7f8]" data-testid="forecast-adjusted-v2-overview">
      <HubStandaloneChrome active="Forecast" />

      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
        {isPublic ? (
          <div
            className="rounded border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800"
            data-testid="forecast-adjusted-v2-public-disclosure"
          >
            Experimental Adjusted Forecast estimates use assumed purity and external shelf-class
            reference multipliers. They are not validated predictions, guaranteed registrations, or
            hard market ceilings. Measured ActiveDNS matches remain separate from modeled values.
          </div>
        ) : (
          <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Development-gated preview — not the production Forecast publication. Production remains
            Modern / Historic / Blend on <code>real-data-v1</code> unless primary activation is
            separately enabled.
          </div>
        )}

        {showDecemberCoverage ? (
          <div
            className="mt-3 rounded border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800"
            data-testid="forecast-december-source-coverage"
          >
            <p className="font-bold">Source coverage update — December 2026</p>
            <p className="mt-1">
              This forecast uses the December 7, 2026 ActiveDNS snapshot, covering approximately
              138.8 million observed domains across seven reference TLDs, compared with 89.8 million
              in the previous November snapshot. Changes in estimated registrations reflect expanded
              observation coverage and should not be interpreted as equivalent growth in actual
              registration demand. The forecasting methodology and planning assumptions remain
              unchanged.
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Source: ActiveDNS —{" "}
              <a className="underline" href="https://activedns.net/" rel="noreferrer" target="_blank">
                https://activedns.net/
              </a>
            </p>
            <p className="sr-only">{FORECAST_REAL_DATA_V2_SOURCE_COVERAGE_DISCLOSURE}</p>
          </div>
        ) : null}

        <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
          {catalog.title}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">{catalog.heading}</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">{catalog.disclaimer}</p>
        <p className="mt-1 text-xs text-slate-600" data-testid="forecast-adjusted-v2-snapshot">
          Evidence snapshot: {formatForecastSnapshotDateLabel(catalog.snapshotDate)} (
          {catalog.snapshotDate})
        </p>

        <section className="mt-5 grid gap-3 rounded border border-slate-200 bg-white p-4 sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Selected / current
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {formatCount(catalog.applicationCoverageSelectedCurrent)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Adjusted estimates
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {formatCount(catalog.summary.estimatedStringCount)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Morphological watchlist
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {formatCount(catalog.summary.morphologicalRiskCount)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Shelf multipliers
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-slate-950">
              {catalog.shelfMultipliers.low} / {catalog.shelfMultipliers.middle} /{" "}
              {catalog.shelfMultipliers.high}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              External reference —{" "}
              <a className="underline" href={catalog.shelfSource.url} rel="noreferrer" target="_blank">
                Toyroom
              </a>
            </p>
          </div>
        </section>

        <section className="mt-5 rounded border border-slate-200 bg-white p-4 text-sm text-slate-700">
          <h2 className="text-sm font-bold text-slate-950">How the estimate is calculated</h2>
          <p className="mt-2">{catalog.methodologySummary}</p>
          <p className="mt-2 text-xs text-slate-600">{catalog.purityDisclaimer}</p>
        </section>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            Search extension
            <input
              data-testid="forecast-adjusted-v2-search"
              className="min-w-[220px] rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-950"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder=".hub"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            Purity filter
            <select
              data-testid="forecast-adjusted-v2-risk-filter"
              className="rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-950"
              value={riskFilter}
              onChange={(event) => {
                setRiskFilter(event.target.value as typeof riskFilter);
                setPage(1);
              }}
            >
              <option value="all">All profiles</option>
              <option value="morphological">Morphological / ambiguous</option>
              <option value="general">General / unreviewed</option>
            </select>
          </label>
          <Link
            href={isPublic ? forecastLegacyOverviewHref() : forecastOverviewHref()}
            className="ml-auto text-sm font-semibold text-[#006a56] underline"
            data-testid="forecast-adjusted-v2-companion-nav"
          >
            {isPublic ? "Open Legacy Forecast (Modern / Historic / Blend)" : "Back to production Forecast"}
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto rounded border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm" data-testid="forecast-adjusted-v2-table">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2">
                  <button type="button" onClick={() => toggleSort("extension")}>
                    Extension
                  </button>
                </th>
                <th className="px-3 py-2">
                  <button type="button" onClick={() => toggleSort("measured")}>
                    Raw matches
                  </button>
                </th>
                <th className="px-3 py-2">Assumed purity</th>
                <th className="px-3 py-2">Adjusted demand (mid)</th>
                <th className="px-3 py-2">
                  <button type="button" onClick={() => toggleSort("expected")}>
                    Est. 4yr DUM L/M/H
                  </button>
                </th>
                <th className="px-3 py-2">Historic context</th>
              </tr>
            </thead>
            <tbody>
              {paged.rows.map((row) => {
                const source = byLabel.get(row.stringLabel);
                const href = detailHrefFor(row.stringLabel);
                return (
                  <tr
                    key={row.stringLabel}
                    className="border-b border-slate-100"
                    data-testid={`forecast-adjusted-v2-row-${row.stringLabel}`}
                  >
                    <td className="px-3 py-2 font-semibold text-slate-950">
                      {href ? (
                        <Link href={href} className="text-[#006a56] underline">
                          {row.extension}
                        </Link>
                      ) : (
                        row.extension
                      )}
                      {source?.morphologicalRisk ? (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                          Morph risk
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{formatCount(row.measuredDomainCount)}</td>
                    <td className="px-3 py-2 text-xs text-slate-700">
                      {source?.purityProfileLabel ?? "—"}
                      <div className="text-[11px] text-slate-500">assumed, not measured</div>
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {formatCount(source?.adjustedDemand?.middle ?? null)}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {formatCount(row.conservative)} / {formatCount(row.expected)} /{" "}
                      {formatCount(row.optimistic)}
                    </td>
                    <td className="px-3 py-2 tabular-nums text-xs text-slate-600">
                      {source?.historicBenchmark
                        ? `${formatCount(source.historicBenchmark.low)} / ${formatCount(source.historicBenchmark.middle)} / ${formatCount(source.historicBenchmark.high)}`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
          <p>
            Showing {paged.rows.length} of {filtered.length} · page {paged.page} / {paged.pageCount}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
              disabled={paged.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
              disabled={paged.page >= paged.pageCount}
              onClick={() => setPage((p) => Math.min(paged.pageCount, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
