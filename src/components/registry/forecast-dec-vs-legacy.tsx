"use client";

import Link from "next/link";
import { forecastLegacyOverviewHref } from "@/lib/forecast-routes";

/**
 * Concise December Adjusted V2 vs November Legacy comparison — interpretation, not demand growth.
 */
export function ForecastDecVsLegacy({
  isPublic,
  companionHref,
}: {
  isPublic: boolean;
  companionHref?: string;
}) {
  const legacyHref = companionHref ?? (isPublic ? forecastLegacyOverviewHref() : undefined);

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-gradient-to-br from-[#f3f7f6] to-white px-5 py-6 sm:px-7"
      data-testid="forecast-dec-vs-legacy"
      aria-labelledby="forecast-dec-vs-legacy-heading"
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#006a56]">
        December vs Legacy
      </p>
      <h2
        id="forecast-dec-vs-legacy-heading"
        className="mt-1 font-[family-name:var(--font-forecast-display)] text-2xl font-semibold text-slate-950"
      >
        Two releases, two jobs
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
        December Adjusted V2 is the primary research experience. November Legacy retains the
        Modern / Historic / Blend methodology on the earlier evidence snapshot. Differences between
        the releases are not measured demand growth.
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#007d65]/25 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#006a56]">December primary</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li>
              <strong>Source snapshot:</strong> December 7, 2026 ActiveDNS panel (~138.8M domains).
            </li>
            <li>
              <strong>Observation coverage:</strong> broader panel than November; more raw matches
              can appear without proving more demand.
            </li>
            <li>
              <strong>Modeling:</strong> Adjusted V2 — assumed purity × shelf multipliers →
              experimental DUM scenarios.
            </li>
            <li>
              <strong>Interpretation:</strong> planning scenarios with explicit assumptions, not
              expected commercial outcomes.
            </li>
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">November Legacy</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li>
              <strong>Source snapshot:</strong> November evidence (~89.8M domains in the prior panel).
            </li>
            <li>
              <strong>Observation coverage:</strong> narrower panel; retained for continuity and
              comparison.
            </li>
            <li>
              <strong>Modeling:</strong> Modern / Historic / Blend methodology unchanged.
            </li>
            <li>
              <strong>Interpretation:</strong> separate release — open Legacy routes for the prior
              framework and values.
            </li>
          </ul>
        </div>
      </div>

      {legacyHref ? (
        <p className="mt-5">
          <Link
            href={legacyHref}
            className="text-sm font-semibold text-[#006a56] underline underline-offset-2"
            data-testid="forecast-open-legacy"
          >
            Open Legacy Forecast (Modern / Historic / Blend)
          </Link>
        </p>
      ) : null}
    </section>
  );
}
