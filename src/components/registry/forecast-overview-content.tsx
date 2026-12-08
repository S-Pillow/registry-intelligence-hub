"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ForecastAvailability } from "@/components/registry/forecast-link";
import { ForecastMethodologyDisclosure } from "@/components/registry/forecast-methodology-disclosure";
import { HubStandaloneChrome } from "@/components/registry/hub-standalone-chrome";
import { ForecastMiddleComparison } from "@/components/registry/forecast-middle-comparison";
import {
  FORECAST_LOCAL_PREVIEW_PAGE_SIZE,
  filterForecastPreviewRows,
  paginateForecastPreviewRows,
  sortForecastPreviewRows,
  type ForecastLocalPreviewRowView,
  type ForecastLocalPreviewSortDir,
  type ForecastLocalPreviewSortKey,
} from "@/lib/forecast-local-preview";
import type { ForecastCatalogView } from "@/lib/forecast-publication-candidate";
import {
  isForecastRealDataCatalog,
  type ForecastModelKind,
  type ForecastRealDataCatalogView,
  type ForecastRealDataStringView,
} from "@/lib/forecast-real-data";
import {
  forecastDetailHref,
  forecastLegacyDetailHref,
  forecastLegacyOverviewHref,
  forecastOverviewHref,
} from "@/lib/forecast-routes";

function forecastModelTabLabel(key: ForecastModelKind): string {
  if (key === "modern") return "Modern (experimental)";
  if (key === "blend") return "Blend (experimental)";
  return "Historic (shared 39-registry benchmark)";
}

function scenariosForModel(
  row: ForecastRealDataStringView,
  model: ForecastModelKind,
): { low: number | null; middle: number | null; high: number | null } {
  const band = row.models[model].scenarios;
  return {
    low: band?.low ?? null,
    middle: band?.middle ?? null,
    high: band?.high ?? null,
  };
}

function toTableRows(
  catalog: ForecastCatalogView | ForecastRealDataCatalogView,
  model: ForecastModelKind,
): ForecastLocalPreviewRowView[] {
  if (isForecastRealDataCatalog(catalog)) {
    return catalog.strings.map((row) => {
      const band = scenariosForModel(row, model);
      const statusNote = [
        row.confirmedClosedBrand ? "Brand" : null,
        row.contested ? "Contested" : "Uncontested",
        row.models[model].availability === "unavailable" ? `${model} unavailable` : null,
      ]
        .filter(Boolean)
        .join(" · ");
      return {
        stringLabel: row.stringLabel,
        extension: row.extension,
        measuredDomainCount: row.measuredDomainCount ?? null,
        conservative: band.low,
        expected: band.middle,
        optimistic: band.high,
        conversionStatus: row.status,
        statusNote,
        brandDesignationObserved: row.brandDesignationObserved,
        contested: row.contested,
        origins: row.origins,
        fromKnownExcluded: null,
        fromNormalizedApplication: null,
        sourceDetail: row.sourceDetail,
      };
    });
  }
  return catalog.strings.map((row) => ({
    stringLabel: row.stringLabel,
    extension: row.extension,
    measuredDomainCount: row.measuredDomainCount,
    conservative: row.scenarios?.low ?? null,
    expected: row.scenarios?.middle ?? null,
    optimistic: row.scenarios?.high ?? null,
    conversionStatus: row.status,
    statusNote: "",
    brandDesignationObserved: row.brandDesignationObserved,
    contested: row.contested,
    origins: row.origins,
    fromKnownExcluded: null,
    fromNormalizedApplication: null,
    sourceDetail: row.sourceDetail,
  }));
}

function formatCount(value: number | null | undefined): string {
  if (value == null) return "—";
  return value.toLocaleString("en-US");
}

function availabilityLabel(
  conversionStatus: string,
  model: ForecastModelKind,
  conservative: number | null,
): string {
  if (conversionStatus === "demand_unavailable") return "Demand unavailable";
  if (conversionStatus === "estimated") return "Scenarios available";
  if (model !== "modern" && conservative == null) return "Model unavailable";
  return "Scenarios not recommended";
}

export function ForecastOverviewContent({
  catalog,
  accessLabel,
  initialModel = "modern",
  archiveNotice,
  routeMode = "primary",
  companionNav,
}: {
  catalog: ForecastCatalogView | ForecastRealDataCatalogView;
  /** Development-only or archive banner. Omit for ordinary production visitors. */
  accessLabel?: string;
  /** Server-selected model (URL `?model=`). Rankings follow this without client-only state. */
  initialModel?: ForecastModelKind;
  /** Explains Legacy Forecast archive semantics when set. */
  archiveNotice?: string;
  /** primary = /forecast; legacy = /forecast/legacy archive paths. */
  routeMode?: "primary" | "legacy";
  companionNav?: { href: string; label: string };
}) {
  const overviewHrefForModel =
    routeMode === "legacy" ? forecastLegacyOverviewHref : forecastOverviewHref;
  const detailHrefForLabel =
    routeMode === "legacy" ? forecastLegacyDetailHref : forecastDetailHref;
  const realCatalog = isForecastRealDataCatalog(catalog) ? catalog : null;
  const availability: ForecastAvailability = useMemo(
    () => ({ enabled: true, labels: catalog.labelSet }),
    [catalog.labelSet],
  );
  const model = initialModel;
  const baseRows = useMemo(() => toTableRows(catalog, model), [catalog, model]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "contested" | "uncontested" | "brand">(
    "all",
  );
  const [sortKey, setSortKey] = useState<ForecastLocalPreviewSortKey>("expected");
  const [sortDir, setSortDir] = useState<ForecastLocalPreviewSortDir>("desc");
  const [page, setPage] = useState(1);

  const statusFiltered = useMemo(() => {
    if (!realCatalog || statusFilter === "all") return baseRows;
    const byLabel = new Map(
      realCatalog.strings.map((s) => [s.stringLabel, s] as const),
    );
    return baseRows.filter((row) => {
      const s = byLabel.get(row.stringLabel);
      if (!s) return false;
      if (statusFilter === "brand") return s.confirmedClosedBrand;
      if (statusFilter === "contested") return s.contested && !s.confirmedClosedBrand;
      return !s.contested && !s.confirmedClosedBrand;
    });
  }, [baseRows, realCatalog, statusFilter]);

  const filtered = useMemo(
    () =>
      sortForecastPreviewRows(
        filterForecastPreviewRows(statusFiltered, query),
        sortKey,
        sortDir,
      ),
    [statusFiltered, query, sortKey, sortDir],
  );
  const paged = useMemo(
    () => paginateForecastPreviewRows(filtered, page, FORECAST_LOCAL_PREVIEW_PAGE_SIZE),
    [filtered, page],
  );

  const spotlight = filtered.slice(0, 5);

  function toggleSort(next: ForecastLocalPreviewSortKey) {
    if (sortKey === next) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(next);
      setSortDir(next === "extension" ? "asc" : "desc");
    }
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#f4f7f8]" data-testid="forecast-overview-page">
      <HubStandaloneChrome active="Forecast" />

      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6" data-testid="forecast-overview-main">
        {accessLabel ? (
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
            {accessLabel}
          </p>
        ) : null}
        <h1
          className={`text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl ${
            accessLabel ? "mt-2" : ""
          }`}
        >
          {catalog.heading}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">
          Explore observed domain-name matches and experimental registration scenarios for proposed
          2026 extensions
          {realCatalog ? " confirmed on String Confirmation Day" : ""}.
        </p>
        {archiveNotice ? (
          <div
            className="mt-4 rounded border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-800"
            data-testid="forecast-legacy-archive-notice"
          >
            {archiveNotice}
          </div>
        ) : null}
        {companionNav ? (
          <p className="mt-3 text-sm">
            <Link
              href={companionNav.href}
              className="font-semibold text-[#006a56] underline"
              data-testid="forecast-companion-nav"
            >
              {companionNav.label}
            </Link>
          </p>
        ) : null}

        {realCatalog ? (
          <section
            className="mt-5 rounded border border-slate-200 bg-white p-4"
            data-testid="forecast-overview-coverage"
          >
            <h2 className="text-sm font-bold text-slate-950">Confirmed proposed strings (SCD)</h2>
            <p className="mt-1 text-xs text-slate-600">{realCatalog.applicationCoverage.coverageNote}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <SummaryStat
                label="Selected current strings"
                value={realCatalog.applicationCoverage.selectedCurrentStringCount}
              />
              <SummaryStat
                label="Active applications"
                value={realCatalog.applicationCoverage.activeApplications}
              />
              <SummaryStat
                label="Deactivated (originals)"
                value={realCatalog.applicationCoverage.deactivatedApplications}
              />
              <SummaryStat
                label="Withdrawn"
                value={realCatalog.applicationCoverage.withdrawnApplications}
              />
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Snapshot {realCatalog.applicationCoverage.snapshotId} · published{" "}
              {realCatalog.applicationCoverage.publishedAt.slice(0, 10)}. Deactivated originals and
              withdrawn applications stay in historical context — not the current forecast universe.
            </p>
          </section>
        ) : null}

        <section
          className="mt-5 grid gap-3 rounded border border-slate-200 bg-white p-4 sm:grid-cols-4"
          data-testid="forecast-overview-summary"
        >
          <SummaryStat label="Measured strings" value={catalog.summary.measuredStringCount} />
          <SummaryStat label="With scenarios" value={catalog.summary.estimatedStringCount} />
          <SummaryStat
            label="Scenarios not recommended"
            value={catalog.summary.conversionNotRecommendedCount}
          />
          <SummaryStat label="Zero measured matches" value={catalog.summary.zeroMeasuredDemandCount} />
        </section>

        {realCatalog ? (
          <section
            className="mt-5 rounded border border-slate-200 bg-white p-4"
            data-testid="forecast-overview-models"
          >
            <h2 className="text-sm font-bold text-slate-950">Model comparison</h2>
            <p className="mt-1 text-xs text-slate-600">
              Rankings below follow the selected model. Modern and Blend are experimental.
              Historic is a shared 39-registry historical benchmark. Unavailable models are not
              filled with fabricated numbers.
            </p>
            <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Forecast model">
              {(["modern", "historic", "blend"] as const).map((key) => {
                const availability = realCatalog.modelAvailability[key];
                const active = model === key;
                const disabled = availability === "unavailable";
                const className = `rounded border px-3 py-1.5 text-sm font-semibold ${
                  active
                    ? "border-[#006a56] bg-[#006a56] text-white"
                    : "border-slate-300 bg-white text-slate-800"
                } ${disabled ? "pointer-events-none opacity-40" : ""}`;
                const label = forecastModelTabLabel(key);
                if (disabled) {
                  return (
                    <span
                      key={key}
                      role="tab"
                      aria-selected={active}
                      aria-disabled="true"
                      className={className}
                      data-testid={`forecast-model-tab-${key}`}
                    >
                      {label}
                      <span className="ml-1 text-[10px] font-normal uppercase tracking-wide opacity-80">
                        unavailable
                      </span>
                    </span>
                  );
                }
                return (
                  <Link
                    key={key}
                    href={overviewHrefForModel({ model: key })}
                    role="tab"
                    aria-selected={active}
                    className={className}
                    data-testid={`forecast-model-tab-${key}`}
                    onClick={() => setPage(1)}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-600" data-testid="forecast-model-note">
              {realCatalog.modelNotes[model]}
            </p>
          </section>
        ) : null}

        <div className="mt-5">
          <ForecastMethodologyDisclosure catalog={catalog} />
        </div>

        <section className="mt-5 rounded border border-slate-200 bg-white p-4" data-testid="forecast-overview-spotlight">
          <h2 className="text-sm font-bold text-slate-950">
            Middle scenario comparison (current listing)
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            First rows of the current search and sort, drawn on one shared Middle scale. Measured
            matches are shown separately; missing estimates are not charted as zero.
          </p>
          <div className="mt-4">
            <ForecastMiddleComparison
              availability={availability}
              routeMode={routeMode}
              rows={spotlight.map((row) => ({
                stringLabel: row.stringLabel,
                extension: row.extension,
                middle: row.expected,
                measuredDomainCount: row.measuredDomainCount,
              }))}
            />
          </div>
        </section>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block text-sm text-slate-700">
              <span className="mb-1 block font-semibold text-slate-900">Search extension</span>
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="wdo or .wdo"
                className="w-full min-w-[16rem] rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-[#006a56] focus:outline-none focus:ring-1 focus:ring-[#006a56]"
                data-testid="forecast-overview-search"
              />
            </label>
            {realCatalog ? (
              <label className="block text-sm text-slate-700">
                <span className="mb-1 block font-semibold text-slate-900">Application status</span>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as typeof statusFilter);
                    setPage(1);
                  }}
                  className="w-full min-w-[12rem] rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-[#006a56] focus:outline-none focus:ring-1 focus:ring-[#006a56]"
                  data-testid="forecast-overview-status-filter"
                >
                  <option value="all">All current strings</option>
                  <option value="uncontested">Uncontested</option>
                  <option value="contested">Contested</option>
                  <option value="brand">Brand-designated</option>
                </select>
              </label>
            ) : null}
          </div>
          <p className="text-xs text-slate-600" data-testid="forecast-overview-result-count">
            {filtered.length.toLocaleString("en-US")} matching · page {paged.page} of {paged.pageCount}
          </p>
        </div>

        <div className="mt-3 overflow-x-auto rounded border border-slate-200 bg-white">
          <table className="min-w-full border-collapse text-left text-sm" data-testid="forecast-overview-table">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <SortHeader label="Extension" active={sortKey === "extension"} dir={sortDir} onClick={() => toggleSort("extension")} />
                <SortHeader label="Measured matches" active={sortKey === "measured"} dir={sortDir} onClick={() => toggleSort("measured")} align="right" />
                <th className="px-3 py-2 text-right font-semibold">Low</th>
                <SortHeader label="Middle" active={sortKey === "expected"} dir={sortDir} onClick={() => toggleSort("expected")} align="right" />
                <th className="px-3 py-2 text-right font-semibold">High</th>
                <th className="px-3 py-2 font-semibold">Forecast availability</th>
                {realCatalog ? <th className="px-3 py-2 font-semibold">Context</th> : null}
                <th className="px-3 py-2 font-semibold">Source</th>
              </tr>
            </thead>
            <tbody>
              {paged.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={realCatalog ? 8 : 7}
                    className="px-3 py-10 text-center text-slate-600"
                    data-testid="forecast-overview-empty"
                  >
                    No extensions match this search.
                  </td>
                </tr>
              ) : (
                paged.rows.map((row) => (
                  <tr
                    key={row.stringLabel}
                    className="border-t border-slate-100 odd:bg-white even:bg-slate-50/40"
                    data-testid={`forecast-overview-row-${row.stringLabel}`}
                  >
                    <td className="px-3 py-2 font-mono font-semibold">
                      <Link
                        href={detailHrefForLabel(row.stringLabel) ?? "#"}
                        className="text-[#006a56] underline-offset-2 hover:underline"
                      >
                        {row.extension}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCount(row.measuredDomainCount)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCount(row.conservative)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCount(row.expected)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCount(row.optimistic)}</td>
                    <td className="px-3 py-2 text-slate-700">
                      {availabilityLabel(row.conversionStatus, model, row.conservative)}
                    </td>
                    {realCatalog ? (
                      <td className="px-3 py-2 text-xs text-slate-600">{row.statusNote || "—"}</td>
                    ) : null}
                    <td className="px-3 py-2 text-xs text-slate-600">{row.sourceDetail}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-xs text-slate-500 sm:hidden">Scroll sideways to see all columns.</p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold disabled:opacity-40"
            disabled={paged.page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            data-testid="forecast-overview-prev"
          >
            Previous
          </button>
          <p className="text-xs text-slate-600">
            Showing {paged.rows.length} of {filtered.length} · {FORECAST_LOCAL_PREVIEW_PAGE_SIZE} per page
          </p>
          <button
            type="button"
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold disabled:opacity-40"
            disabled={paged.page >= paged.pageCount}
            onClick={() => setPage((p) => Math.min(paged.pageCount, p + 1))}
            data-testid="forecast-overview-next"
          >
            Next
          </button>
        </div>

        {realCatalog && realCatalog.historicalContext.length > 0 ? (
          <section
            className="mt-8 rounded border border-slate-200 bg-white p-4"
            data-testid="forecast-overview-historical-context"
          >
            <h2 className="text-sm font-bold text-slate-950">Historical context (not current)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Deactivated originals and withdrawn applications remain visible here for provenance.
              They do not drive rankings or scenario estimates.
            </p>
            <ul className="mt-3 max-h-48 space-y-1 overflow-y-auto text-xs text-slate-700">
              {realCatalog.historicalContext.slice(0, 40).map((entry) => (
                <li key={`${entry.kind}:${entry.applicationId}:${entry.stringLabel}`}>
                  <span className="font-mono font-semibold">.{entry.stringLabel}</span>
                  {" — "}
                  {entry.kind === "deactivated_original" ? "deactivated original" : "withdrawn"}
                  {entry.relatedCurrentString
                    ? ` → current .${entry.relatedCurrentString}`
                    : ""}
                  {" · "}
                  {entry.applicantLegalName}
                </li>
              ))}
              {realCatalog.historicalContext.length > 40 ? (
                <li className="text-slate-500">
                  …and {realCatalog.historicalContext.length - 40} more
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}

function SummaryStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-slate-950">{value.toLocaleString("en-US")}</p>
    </div>
  );
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
  align = "left",
}: {
  label: string;
  active: boolean;
  dir: ForecastLocalPreviewSortDir;
  onClick: () => void;
  align?: "left" | "right";
}) {
  return (
    <th
      className={`px-3 py-2 font-semibold ${align === "right" ? "text-right" : "text-left"}`}
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1 ${align === "right" ? "flex-row-reverse" : ""} ${
          active ? "text-[#006a56]" : "text-slate-600"
        }`}
        aria-label={`Sort by ${label}`}
      >
        <span>{label}</span>
        <span aria-hidden className="text-[10px]">
          {active ? (dir === "asc" ? "▲" : "▼") : "◇"}
        </span>
      </button>
    </th>
  );
}
