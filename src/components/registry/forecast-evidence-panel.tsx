"use client";

import {
  FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS,
  FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS,
  FORECAST_REAL_DATA_V2_SNAPSHOT_DATE,
} from "@/lib/forecast-real-data-v2-release";

function formatMillions(value: number): string {
  return `${(value / 1_000_000).toFixed(1)} million`;
}

/**
 * December ActiveDNS evidence band — measured observation coverage, not modeled demand.
 */
export function ForecastEvidencePanel({
  snapshotDate,
  referencePanelTlds,
  showDecemberCoverage,
}: {
  snapshotDate: string;
  referencePanelTlds: string[];
  showDecemberCoverage: boolean;
}) {
  const tldCount = referencePanelTlds.length;
  const decemberDomains = FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS;
  const novemberDomains = FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS;

  return (
    <section
      className="forecast-evidence-panel relative overflow-hidden rounded-2xl border border-white/10 bg-[#13202c] px-5 py-6 text-slate-100 sm:px-7"
      data-testid="forecast-evidence-panel"
      aria-labelledby="forecast-evidence-heading"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse at 12% 20%, rgba(114,223,180,0.22), transparent 45%), radial-gradient(ellipse at 88% 0%, rgba(61,143,122,0.18), transparent 40%)",
        }}
      />
      <div className="relative">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7eb8a6]">
          Observed evidence
        </p>
        <h2
          id="forecast-evidence-heading"
          className="mt-2 max-w-2xl font-[family-name:var(--font-forecast-display)] text-2xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          What the ActiveDNS snapshot actually counted
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
          We estimate experimental registration scenarios from public suffix matches in a reference
          DNS panel. Expanded observation coverage can raise modeled estimates without proving an
          equivalent rise in real-world demand.
        </p>

        {showDecemberCoverage ? (
          <div data-testid="forecast-december-source-coverage">
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="border-l-2 border-[#72dfb4] pl-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                December panel
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                ~{formatMillions(decemberDomains)}
              </dd>
              <p className="mt-1 text-xs text-slate-400">
                observed domains · {FORECAST_REAL_DATA_V2_SNAPSHOT_DATE.replaceAll("-", " / ")}
              </p>
            </div>
            <div className="border-l-2 border-white/20 pl-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Reference TLDs
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                {tldCount || 7}
              </dd>
              <p className="mt-1 text-xs text-slate-400">
                {tldCount > 0 ? referencePanelTlds.join(", ") : "seven reference TLDs"}
              </p>
            </div>
            <div className="border-l-2 border-white/20 pl-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                November comparison
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                ~{formatMillions(novemberDomains)}
              </dd>
              <p className="mt-1 text-xs text-slate-400">prior evidence snapshot (Legacy)</p>
            </div>
          </dl>
          <p className="mt-4 text-sm text-slate-300">
            This forecast uses the December 7, 2026 ActiveDNS snapshot, covering approximately 138.8
            million observed domains across seven reference TLDs, compared with 89.8 million in the
            previous November snapshot. Changes in estimated registrations reflect expanded
            observation coverage and should not be interpreted as equivalent growth in actual
            registration demand.
          </p>
          </div>
        ) : (
          <p className="mt-5 text-sm text-slate-300" data-testid="forecast-evidence-generic">
            Evidence snapshot date: {snapshotDate}. Panel composition follows the selected publication
            release metadata.
          </p>
        )}

        <p className="mt-5 text-xs text-slate-500">
          Source: ActiveDNS (https://activedns.net/) · measure: panel-declared observed domains ·
          date: {showDecemberCoverage ? FORECAST_REAL_DATA_V2_SNAPSHOT_DATE : snapshotDate} ·
          comparison basis: November vs December panel coverage
        </p>
      </div>
    </section>
  );
}
