import Link from "next/link";
import { HubStandaloneChrome } from "@/components/registry/hub-standalone-chrome";
import type {
  ForecastAdjustedV2CatalogView,
  ForecastAdjustedV2Row,
} from "@/lib/forecast-adjusted-demand-v2";
import { formatForecastSnapshotDateLabel } from "@/components/registry/forecast-methodology-disclosure";
import {
  forecastAdjustedV2Href,
  forecastLegacyDetailHref,
  forecastLegacyOverviewHref,
  forecastOverviewHref,
} from "@/lib/forecast-routes";
import { isDecemberRealDataV2Evidence } from "@/lib/forecast-real-data-v2-release";

function formatCount(value: number | null | undefined): string {
  if (value == null) return "—";
  return value.toLocaleString("en-US");
}

function bandText(band: { low: number; middle: number; high: number } | null): string {
  if (!band) return "—";
  return `${formatCount(band.low)} / ${formatCount(band.middle)} / ${formatCount(band.high)}`;
}

export function ForecastAdjustedV2DetailContent({
  catalog,
  row,
  presentation = "preview",
}: {
  catalog: ForecastAdjustedV2CatalogView;
  row: ForecastAdjustedV2Row;
  presentation?: "preview" | "public";
}) {
  const isPublic = presentation === "public";
  const showDecemberCoverage = isDecemberRealDataV2Evidence({
    snapshotDate: catalog.snapshotDate,
    measuredDemandSourceId: catalog.measuredDemandSourceId,
  });
  const overviewHref = isPublic ? forecastOverviewHref() : forecastAdjustedV2Href();
  const companionHref = isPublic
    ? forecastLegacyDetailHref(row.stringLabel)
    : forecastLegacyOverviewHref();

  return (
    <div className="min-h-screen bg-[#f4f7f8]" data-testid="forecast-adjusted-v2-detail">
      <HubStandaloneChrome
        active="Forecast"
        breadcrumb={
          <span className="border-b-2 border-[#006a56] px-2 py-2.5 text-center text-xs font-semibold leading-tight text-[#006a56] sm:px-3 sm:py-3 sm:text-left sm:text-sm">
            {row.extension}
          </span>
        }
      />

      <main className="mx-auto max-w-[960px] px-4 py-6 sm:px-6">
        {isPublic ? (
          <div
            className="rounded border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800"
            data-testid="forecast-adjusted-v2-public-disclosure"
          >
            {catalog.title} — planning assumptions, not a validated prediction. Assumed purity is
            provisional; measured matches remain separate from modeled estimates.
          </div>
        ) : (
          <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {catalog.title} preview — planning assumptions, not a validated prediction.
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
              138.8 million observed domains across seven reference TLDs, compared with 89.8
              million in November. Changes in estimated registrations reflect expanded observation
              coverage and should not be read as equivalent growth in registration demand. The
              forecasting methodology and planning assumptions remain unchanged.
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Source: ActiveDNS —{" "}
              <a className="underline" href="https://activedns.net/" rel="noreferrer" target="_blank">
                https://activedns.net/
              </a>
            </p>
          </div>
        ) : null}

        <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
          Proposed extension
        </p>
        <h1
          className="mt-2 text-3xl font-bold tracking-tight text-slate-950"
          data-testid="forecast-adjusted-v2-detail-heading"
        >
          {row.extension}
        </h1>
        <p className="mt-2 text-sm text-slate-700">{row.statusNote}</p>
        <p className="mt-1 text-xs text-slate-600" data-testid="forecast-adjusted-v2-snapshot">
          Evidence snapshot: {formatForecastSnapshotDateLabel(catalog.snapshotDate)} (
          {catalog.snapshotDate})
        </p>

        {row.morphologicalRisk ? (
          <div
            className="mt-4 rounded border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            data-testid="forecast-adjusted-v2-morph-warning"
          >
            <p className="font-bold">Morphological-risk watchlist</p>
            <p className="mt-1">{row.morphologicalRiskReason}</p>
            <p className="mt-1 text-xs">
              Assumed purity profile: {row.purityProfileLabel} (
              {Math.round(row.purityRates.low * 100)}% / {Math.round(row.purityRates.middle * 100)}% /{" "}
              {Math.round(row.purityRates.high * 100)}%) — planning assumption, not measured.
            </p>
          </div>
        ) : null}

        <section className="mt-5 grid gap-3 rounded border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Raw observed domain matches
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {formatCount(row.measuredDomainCount)}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {showDecemberCoverage
                ? "Measured ActiveDNS evidence from the December 7, 2026 snapshot."
                : "Measured ActiveDNS evidence from the selected publication release."}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Assumed purity profile
            </p>
            <p className="mt-1 text-lg font-bold text-slate-950">{row.purityProfileLabel}</p>
            <p className="mt-1 text-xs text-slate-600">
              {Math.round(row.purityRates.low * 100)}% / {Math.round(row.purityRates.middle * 100)}% /{" "}
              {Math.round(row.purityRates.high * 100)}% · {row.purityClassification.replace("_", " ")}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Adjusted demand L/M/H
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums">{bandText(row.adjustedDemand)}</p>
            <p className="mt-1 text-xs text-slate-600">Raw matches × assumed purity.</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Estimated ~4-year DUM L/M/H
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums">{bandText(row.estimatedDum)}</p>
            <p className="mt-1 text-xs text-slate-600">
              Ordinary shelf distribution · Toyroom {catalog.shelfMultipliers.low} /{" "}
              {catalog.shelfMultipliers.middle} / {catalog.shelfMultipliers.high}
            </p>
          </div>
        </section>

        <section className="mt-5 rounded border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-slate-950">Historical benchmark (context only)</h2>
          <p className="mt-2 text-lg font-semibold tabular-nums text-slate-950">
            {bandText(row.historicBenchmark)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Shared 39-registry GA+4 cohort reference. Not averaged into Adjusted V2.
          </p>
          {row.legacyModern ? (
            <p className="mt-3 text-xs text-slate-600" data-testid="forecast-adjusted-v2-legacy-modern">
              Earlier Modern model (unchanged): {bandText(row.legacyModern)}
            </p>
          ) : (
            <p className="mt-3 text-xs text-slate-600">Earlier Modern model scenarios unavailable.</p>
          )}
        </section>

        <section className="mt-5 rounded border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-slate-950">Calculation</h2>
          <p className="mt-2 text-sm text-slate-700" data-testid="forecast-adjusted-v2-explanation">
            {row.calculationExplanation}
          </p>
        </section>

        <section className="mt-5 rounded border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-slate-950">Applications</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {row.applicantLegalNames.map((name, index) => (
              <li key={`${name}-${index}`}>
                {row.applicantHrefs[index] ? (
                  <Link href={row.applicantHrefs[index]!} className="text-[#006a56] underline">
                    {name}
                  </Link>
                ) : (
                  name
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">
            Application IDs: {row.applicationIds.join(", ") || "—"}
            {row.contested ? " · Contested (demand estimated without predicting a winner)" : ""}
          </p>
        </section>

        <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href={overviewHref} className="text-[#006a56] underline">
            Back to Adjusted Forecast list
          </Link>
          {companionHref ? (
            <Link
              href={companionHref}
              className="text-[#006a56] underline"
              data-testid="forecast-adjusted-v2-detail-companion-nav"
            >
              {isPublic
                ? "Open Legacy Forecast detail"
                : "Open Legacy Forecast archive"}
            </Link>
          ) : null}
        </div>
      </main>
    </div>
  );
}
