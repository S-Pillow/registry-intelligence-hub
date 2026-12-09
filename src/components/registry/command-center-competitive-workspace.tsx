"use client";

import Link from "next/link";
import type { CommandCenterIntelligenceV2 } from "@/lib/command-center-intelligence-v2";
import type { ObservatoryCompetitiveMetrics } from "@/lib/command-center-observatory-metrics";

function pct(share: number | null | undefined, digits = 1): string {
  if (share == null || !Number.isFinite(share)) return "—";
  return `${(share * 100).toFixed(digits)}%`;
}

function formatCount(n: number | null | undefined): string {
  if (n == null) return "—";
  return n.toLocaleString("en-US");
}

export function CommandCenterCompetitiveWorkspace({
  intelligence,
  metrics,
}: {
  intelligence: CommandCenterIntelligenceV2;
  metrics: ObservatoryCompetitiveMetrics;
}) {
  const applicant = metrics.applicantConcentration;
  const exposure = metrics.contentionExposure;
  const distribution =
    intelligence.competitiveStructure.status === "available"
      ? intelligence.competitiveStructure.setSizeDistribution
      : [];
  const maxSetCount = Math.max(1, ...distribution.map((d) => d.setCount));
  const topApplicants = applicant?.ranked.slice(0, 10) ?? [];
  const maxAppCount = Math.max(1, ...topApplicants.map((r) => r.applicationCount));

  return (
    <section
      aria-labelledby="cc-obs-competitive-heading"
      className="rih-obs-panel space-y-6 rounded-2xl p-5 sm:p-6"
      data-testid="cc-obs-competitive-workspace"
    >
      <header className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
          Competitive intelligence
        </p>
        <h2
          id="cc-obs-competitive-heading"
          className="rih-obs-headline mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
        >
          Where application activity concentrates
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-700">
          Concentration here measures how applications cluster among applicants and official
          initial contention sets — not commercial registry market power or award likelihood.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Applicant concentration */}
        <div data-testid="cc-obs-applicant-concentration" className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Applicant application concentration</h3>
          {applicant ? (
            <>
              <p className="text-sm leading-6 text-slate-700">
                The top five applicants account for{" "}
                <strong className="rih-obs-metric">{pct(applicant.topFiveShare)}</strong> of
                represented application rows; the top ten hold{" "}
                <strong className="rih-obs-metric">{pct(applicant.topTenShare)}</strong>. HHI across
                the full applicant distribution is{" "}
                <strong className="rih-obs-metric" data-testid="cc-obs-applicant-hhi">
                  {applicant.hhi.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                </strong>
                .
              </p>
              <ul className="space-y-2" data-testid="cc-obs-applicant-bars">
                {topApplicants.map((row) => (
                  <li key={row.applicant} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-xs">
                    <div>
                      <p className="truncate font-medium text-slate-800" title={row.applicant}>
                        <span className="rih-obs-metric text-slate-500">#{row.rank}</span>{" "}
                        {row.applicant}
                      </p>
                      <div className="mt-1 h-2 rounded-full bg-slate-100">
                        <div
                          className="rih-hist-bar h-2 rounded-full bg-[#007d65]"
                          style={{ width: `${(row.applicationCount / maxAppCount) * 100}%` }}
                        />
                      </div>
                    </div>
                    <p className="rih-obs-metric self-end text-slate-700">
                      {formatCount(row.applicationCount)}
                    </p>
                  </li>
                ))}
              </ul>
              <dl className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600 sm:grid-cols-4">
                <div>
                  <dt>Measure</dt>
                  <dd className="font-medium text-slate-800">{applicant.measure}</dd>
                </div>
                <div>
                  <dt>Unit</dt>
                  <dd className="font-medium text-slate-800">{applicant.unit}</dd>
                </div>
                <div>
                  <dt>Denominator</dt>
                  <dd className="font-medium text-slate-800" data-testid="cc-obs-applicant-denom">
                    {formatCount(applicant.representedApplicationCount)}{" "}
                    {applicant.denominatorLabel}
                  </dd>
                </div>
                <div>
                  <dt>Source</dt>
                  <dd className="font-medium text-slate-800">{applicant.source}</dd>
                </div>
              </dl>
              <p className="text-xs">
                <Link
                  href="/competitive-landscape"
                  className="font-semibold text-[#006a56] underline-offset-2 hover:underline"
                  data-testid="cc-obs-applicant-drilldown"
                >
                  Rank applicants on Competitive Landscape
                </Link>
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-600">Applicant concentration unavailable.</p>
          )}
        </div>

        {/* Contention intensity + exposure */}
        <div className="space-y-5">
          <div data-testid="cc-obs-contention-intensity">
            <h3 className="text-sm font-semibold text-slate-900">Official contention intensity</h3>
            {intelligence.competitiveStructure.status === "available" && distribution.length > 0 ? (
              <>
                <p className="mt-1 text-sm leading-6 text-slate-700">
                  Official initial contention sets vary by how many applications they contain. Bars
                  show set counts by application-set size — not exact-string groupings.
                </p>
                <ul className="mt-3 space-y-1.5" aria-label="Contention set-size distribution">
                  {distribution.slice(0, 12).map((row) => (
                    <li key={row.size} className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-2 text-xs">
                      <span className="rih-obs-metric text-slate-600">{row.size} apps</span>
                      <div className="h-2 rounded-full bg-slate-100">
                        <div
                          className="rih-hist-bar h-2 rounded-full bg-[#0c2233]"
                          style={{ width: `${(row.setCount / maxSetCount) * 100}%` }}
                        />
                      </div>
                      <span className="rih-obs-metric text-right text-slate-700">
                        {formatCount(row.setCount)}
                      </span>
                    </li>
                  ))}
                </ul>
                {intelligence.competitiveStructure.largestSetSize != null ? (
                  <p className="mt-2 text-xs text-slate-600">
                    Largest set:{" "}
                    <strong className="rih-obs-metric">
                      {intelligence.competitiveStructure.largestSetSize}
                    </strong>{" "}
                    applications
                  </p>
                ) : null}
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-600">
                Official set-size distribution unavailable while contention overlay is withheld.
              </p>
            )}
          </div>

          <div data-testid="cc-obs-contention-exposure">
            <h3 className="text-sm font-semibold text-slate-900">Contention exposure</h3>
            {exposure.status === "available" ? (
              <>
                <p className="mt-1 text-sm leading-6 text-slate-700">
                  <strong className="rih-obs-metric" data-testid="cc-obs-exposure-share">
                    {pct(exposure.share, 2)}
                  </strong>{" "}
                  of represented applications (
                  <span className="rih-obs-metric">{formatCount(exposure.applicationsInContention)}</span>{" "}
                  of{" "}
                  <span className="rih-obs-metric">
                    {formatCount(exposure.representedApplicationCount)}
                  </span>
                  ) belong to at least one official initial contention set.
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Measure: {exposure.measure}. Deduplicated by application id. Source: {exposure.source}.
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-600" data-testid="cc-obs-exposure-unavailable">
                {exposure.reason}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Org concentration + GoDaddy footprint */}
      <div className="grid gap-6 border-t border-slate-200 pt-5 lg:grid-cols-2">
        <div data-testid="cc-obs-org-concentration">
          <h3 className="text-sm font-semibold text-slate-900">
            Confirmed Organization concentration
          </h3>
          {metrics.organizationConcentration.available ? (
            <>
              <p className="mt-1 text-sm leading-6 text-slate-700">
                Among the confirmed Organization subset (
                <span className="rih-obs-metric">
                  {formatCount(metrics.organizationConcentration.confirmedApplications)}
                </span>{" "}
                applications;{" "}
                <span className="rih-obs-metric">
                  {formatCount(metrics.organizationConcentration.unresolvedApplications)}
                </span>{" "}
                still unresolved), leading organizations by application count:
              </p>
              <ol className="mt-2 space-y-1 text-sm">
                {metrics.organizationConcentration.topOrganizations.map((row, index) => (
                  <li key={row.organizationName} className="flex justify-between gap-3">
                    <span>
                      <span className="rih-obs-metric text-slate-500">{index + 1}.</span>{" "}
                      {row.organizationName}
                      {row.isGodaddy ? (
                        <span className="ml-2 text-[11px] font-semibold text-[#006a56]">GoDaddy</span>
                      ) : null}
                    </span>
                    <span className="rih-obs-metric text-slate-700">
                      {formatCount(row.applicationCount)} · {pct(row.shareOfConfirmedSubset)}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-[11px] text-slate-500" data-testid="cc-obs-org-disclaimer">
                {metrics.organizationConcentration.disclaimer}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-slate-600" data-testid="cc-obs-org-unavailable">
              Confirmed Organization resolution is unavailable for this session — applicant-level
              concentration above remains valid.
            </p>
          )}
        </div>

        <div data-testid="cc-obs-godaddy-footprint">
          <h3 className="text-sm font-semibold text-slate-900">GoDaddy competitive footprint</h3>
          {metrics.godaddyFootprint.interpretation ? (
            <>
              <p className="mt-1 text-sm leading-6 text-slate-700">
                {metrics.godaddyFootprint.interpretation}
              </p>
              <div className="mt-3">
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="rih-hist-bar h-3 rounded-full bg-[#007d65]"
                    style={{
                      width: `${Math.min(100, (metrics.godaddyFootprint.share ?? 0) * 100)}%`,
                    }}
                    data-testid="cc-obs-godaddy-share-bar"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Share of official initial contention sets touched — competitive footprint, not
                  award probability.
                </p>
              </div>
              <p className="mt-2 text-xs">
                <Link
                  href="/contention?view=godaddy"
                  className="font-semibold text-[#006a56] underline-offset-2 hover:underline"
                  data-testid="cc-obs-godaddy-drilldown"
                >
                  Inspect GoDaddy contention exposure
                </Link>
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-slate-600">
              GoDaddy official contention footprint is unavailable for this view.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
