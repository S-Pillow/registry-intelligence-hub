"use client";

import type { ForecastPublicationScenarioBand } from "@/lib/forecast-publication-candidate";
import { FORECAST_PUBLIC_SCENARIO_LABELS } from "@/lib/forecast-publication-candidate";

function formatCount(value: number): string {
  return value.toLocaleString("en-US");
}

/**
 * Comparative low/middle/high visualization with exact values.
 * Scale is truthful to model outputs; not a statistical confidence interval.
 */
export function ForecastScenarioRange({
  scenarios,
  measuredDomainCount,
  extension,
  snapshotDate,
}: {
  scenarios: ForecastPublicationScenarioBand | null;
  measuredDomainCount: number | null;
  extension: string;
  snapshotDate: string;
}) {
  if (!scenarios) {
    return (
      <div
        className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
        data-testid="forecast-scenario-range-unavailable"
        role="status"
      >
        Scenario estimates are unavailable for {extension}.
        {measuredDomainCount == null
          ? " No ActiveDNS measured count is available (not fabricated as zero)."
          : ` The measured match count (${formatCount(measuredDomainCount)}) is retained; conversion to four-year scenarios is not recommended.`}
      </div>
    );
  }

  const max = Math.max(scenarios.low, scenarios.middle, scenarios.high, 1);
  const rows: Array<{ key: keyof ForecastPublicationScenarioBand; label: string; value: number; tone: string }> = [
    { key: "low", label: FORECAST_PUBLIC_SCENARIO_LABELS.low, value: scenarios.low, tone: "bg-[#9fd9c4]" },
    { key: "middle", label: FORECAST_PUBLIC_SCENARIO_LABELS.middle, value: scenarios.middle, tone: "bg-[#007d65]" },
    { key: "high", label: FORECAST_PUBLIC_SCENARIO_LABELS.high, value: scenarios.high, tone: "bg-[#0f3d33]" },
  ];

  return (
    <section
      className="forecast-scenario-range"
      data-testid="forecast-scenario-range"
      aria-labelledby="forecast-scenario-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#006a56]">
            Registration scenarios
          </p>
          <h2
            id="forecast-scenario-heading"
            className="mt-1 font-[family-name:var(--font-forecast-display)] text-2xl font-semibold text-slate-950"
          >
            Low · Middle · High for {extension}
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-600">
          Experimental ~4-year domains under management. The span is a planning range, not a
          confidence interval, award probability, or measured registration outcome.
        </p>
      </div>

      <div
        className="mt-6 space-y-4"
        role="img"
        aria-label={`Low ${scenarios.low}, Middle ${scenarios.middle}, High ${scenarios.high} experimental four-year DUM scenarios for ${extension}`}
      >
        {rows.map((row) => {
          const widthPct = Math.max(3, Math.round((row.value / max) * 100));
          return (
            <div key={row.key} className="grid gap-2 sm:grid-cols-[8rem_1fr_6.5rem] sm:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{row.label}</p>
                <p className="text-[11px] text-slate-500">4-year DUM</p>
              </div>
              <div className="relative h-4 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`forecast-scenario-bar h-full rounded-full ${row.tone}`}
                  style={{ width: `${widthPct}%` }}
                  data-scenario={row.key}
                />
              </div>
              <p className="text-right font-mono text-lg font-semibold tabular-nums text-slate-950">
                {formatCount(row.value)}
              </p>
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-slate-500" data-testid="forecast-scenario-source">
        Measure: EstimatedDum · units: domains under management · horizon: ~4 years · evidence date:{" "}
        {snapshotDate} · comparison basis: same-string Adjusted V2 low/middle/high
      </p>
    </section>
  );
}
