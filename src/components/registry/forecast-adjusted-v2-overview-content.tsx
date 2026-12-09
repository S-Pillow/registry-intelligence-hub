"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { HubStandaloneChrome } from "@/components/registry/hub-standalone-chrome";
import { ForecastCalculationFlow } from "@/components/registry/forecast-calculation-flow";
import { ForecastDecVsLegacy } from "@/components/registry/forecast-dec-vs-legacy";
import { ForecastEvidencePanel } from "@/components/registry/forecast-evidence-panel";
import { ForecastGlossaryDetails } from "@/components/registry/forecast-glossary-details";
import { ForecastScenarioRange } from "@/components/registry/forecast-scenario-range";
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
import "@/components/registry/forecast-vi02.css";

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
  const hubRow = byLabel.get("hub") ?? catalog.strings.find((row) => row.stringLabel === "hub") ?? null;
  const [workedLabel, setWorkedLabel] = useState(hubRow?.stringLabel ?? catalog.strings[0]?.stringLabel ?? "");
  const workedRow = byLabel.get(workedLabel) ?? hubRow;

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
    <div
      className="forecast-vi02-root min-h-screen"
      data-testid="forecast-adjusted-v2-overview"
    >
      <HubStandaloneChrome active="Forecast" />

      <main className="mx-auto max-w-[1200px] px-4 pb-16 pt-0 sm:px-6">
        {/* Hero — brand + research question */}
        <header className="relative overflow-hidden border-b border-slate-200/80 bg-[#0f1c24] text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            aria-hidden
            style={{
              background:
                "radial-gradient(ellipse at 20% 0%, rgba(114,223,180,0.2), transparent 50%), linear-gradient(120deg, transparent 40%, rgba(0,125,101,0.18))",
            }}
          />
          <div className="relative mx-auto max-w-[1200px] px-4 py-10 sm:px-6 sm:py-14">
            <p className="font-mono text-[11px] font-semibold tracking-[0.22em] text-[#72dfb4]">
              REGISTRY INTELLIGENCE HUB · FORECAST
            </p>
            <h1 className="mt-3 max-w-3xl font-[family-name:var(--font-forecast-display)] text-4xl font-semibold tracking-tight sm:text-5xl">
              Experimental registration scenarios from public DNS evidence
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
              What are we estimating, what was observed, which assumptions apply, and which
              four-year domains-under-management scenarios follow — with December Adjusted V2 as
              the primary research path.
            </p>
            {isPublic ? (
              <p
                className="mt-5 max-w-3xl text-sm text-slate-300"
                data-testid="forecast-adjusted-v2-public-disclosure"
              >
                Experimental Adjusted Forecast estimates use assumed purity and external shelf-class
                reference multipliers. They are not validated predictions, guaranteed registrations,
                or hard market ceilings. Measured ActiveDNS matches remain separate from modeled
                values.
              </p>
            ) : (
              <p className="mt-5 max-w-3xl rounded border border-amber-300/40 bg-amber-950/40 px-3 py-2 text-sm text-amber-50">
                Development-gated preview — not the production Forecast publication.
              </p>
            )}
            <p className="mt-3 text-xs text-slate-400" data-testid="forecast-adjusted-v2-snapshot">
              Evidence snapshot: {formatForecastSnapshotDateLabel(catalog.snapshotDate)} (
              {catalog.snapshotDate}) · {catalog.title}
            </p>
            {showDecemberCoverage ? (
              <p className="sr-only">{FORECAST_REAL_DATA_V2_SOURCE_COVERAGE_DISCLOSURE}</p>
            ) : null}
          </div>
        </header>

        <div className="mt-8 space-y-10">
          <ForecastEvidencePanel
            snapshotDate={catalog.snapshotDate}
            referencePanelTlds={catalog.referencePanelTlds}
            showDecemberCoverage={showDecemberCoverage}
          />

          {workedRow ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
                  Worked example string
                  <select
                    className="min-w-[160px] rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-950"
                    value={workedLabel}
                    onChange={(event) => setWorkedLabel(event.target.value)}
                    data-testid="forecast-worked-example-select"
                  >
                    {(() => {
                      const preferred = new Set(
                        ["hub", workedLabel].filter(Boolean) as string[],
                      );
                      const estimated = catalog.strings.filter(
                        (row) => row.estimatedDum != null || preferred.has(row.stringLabel),
                      );
                      const head = estimated.filter((row) => preferred.has(row.stringLabel));
                      const rest = estimated
                        .filter((row) => !preferred.has(row.stringLabel))
                        .slice(0, 80);
                      return [...head, ...rest].map((row) => (
                        <option key={row.stringLabel} value={row.stringLabel}>
                          {row.extension}
                        </option>
                      ));
                    })()}
                  </select>
                </label>
                <p className="pb-2 text-xs text-slate-500">
                  Defaults to .hub when present. Values follow the accepted Adjusted V2 model.
                </p>
              </div>
              <ForecastCalculationFlow row={workedRow} />
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-6 sm:px-7">
                <ForecastScenarioRange
                  scenarios={workedRow.estimatedDum}
                  measuredDomainCount={workedRow.measuredDomainCount}
                  extension={workedRow.extension}
                  snapshotDate={catalog.snapshotDate}
                />
              </div>
            </div>
          ) : null}

          <ForecastGlossaryDetails morphologicalRiskCount={catalog.summary.morphologicalRiskCount} />

          <ForecastDecVsLegacy
            isPublic={isPublic}
            companionHref={isPublic ? forecastLegacyOverviewHref() : forecastOverviewHref()}
          />

          <section
            className="rounded-2xl border border-slate-200 bg-white px-5 py-6 sm:px-7"
            aria-labelledby="forecast-research-table-heading"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#006a56]">
                  Research table
                </p>
                <h2
                  id="forecast-research-table-heading"
                  className="mt-1 font-[family-name:var(--font-forecast-display)] text-2xl font-semibold text-slate-950"
                >
                  All estimated strings
                </h2>
                <p className="mt-1 text-sm text-slate-600">{catalog.disclaimer}</p>
              </div>
              <p className="text-xs text-slate-500">
                Selected / current applications:{" "}
                <span className="font-mono font-semibold text-slate-800">
                  {formatCount(catalog.applicationCoverageSelectedCurrent)}
                </span>
              </p>
            </div>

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
                {isPublic
                  ? "Open Legacy Forecast (Modern / Historic / Blend)"
                  : "Back to production Forecast"}
              </Link>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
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
                Showing {paged.rows.length} of {filtered.length} · page {paged.page} /{" "}
                {paged.pageCount}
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
          </section>
        </div>
      </main>
    </div>
  );
}
