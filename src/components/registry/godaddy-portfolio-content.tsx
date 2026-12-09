"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { HubStandaloneChrome } from "@/components/registry/hub-standalone-chrome";
import type { GodaddyPortfolioViewModel } from "@/lib/godaddy-portfolio-intelligence";
import "@/components/registry/godaddy-portfolio.css";

function formatCount(n: number | null | undefined): string {
  if (n == null) return "—";
  return n.toLocaleString("en-US");
}

function pct(share: number | null | undefined, digits = 1): string {
  if (share == null || !Number.isFinite(share)) return "—";
  return `${(share * 100).toFixed(digits)}%`;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "date unavailable";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 10);
}

function Provenance({
  measure,
  unit,
  denominator,
  source,
  observed,
  testId,
}: {
  measure: string;
  unit: string;
  denominator: string;
  source: string;
  observed: string;
  testId: string;
}) {
  return (
    <dl
      className="mt-2 grid gap-1 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600 sm:grid-cols-2"
      data-testid={testId}
    >
      <div>
        <dt className="inline">Measure: </dt>
        <dd className="inline font-medium text-slate-800">{measure}</dd>
      </div>
      <div>
        <dt className="inline">Unit: </dt>
        <dd className="inline font-medium text-slate-800">{unit}</dd>
      </div>
      <div>
        <dt className="inline">Denominator: </dt>
        <dd className="inline font-medium text-slate-800">{denominator}</dd>
      </div>
      <div>
        <dt className="inline">Source: </dt>
        <dd className="inline font-medium text-slate-800">{source}</dd>
      </div>
      <div>
        <dt className="inline">Observed: </dt>
        <dd className="inline font-medium text-slate-800">{observed}</dd>
      </div>
      <div>
        <dt className="inline">Evidence: </dt>
        <dd className="inline font-medium text-slate-800">public-source publication</dd>
      </div>
    </dl>
  );
}

export function GodaddyPortfolioContent({
  model,
}: {
  model: GodaddyPortfolioViewModel;
}) {
  const [motionReady, setMotionReady] = useState(false);
  const [scenario, setScenario] = useState<"low" | "middle" | "high">("middle");
  const [query, setQuery] = useState("");
  const [contentionOnly, setContentionOnly] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMotionReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return model.explorerRows.filter((row) => {
      if (contentionOnly && !row.inInitialContention) return false;
      if (!q) return true;
      return (
        row.selectedCurrentString.toLowerCase().includes(q)
        || row.originalAppliedForString.toLowerCase().includes(q)
        || row.applicationId.toLowerCase().includes(q)
        || row.applicantLegalName.toLowerCase().includes(q)
      );
    });
  }, [model.explorerRows, query, contentionOnly]);

  const scenarioTotal =
    model.forecast.totals == null ? null : model.forecast.totals[scenario];

  const maxScenario =
    model.forecast.totals == null
      ? 1
      : Math.max(
          1,
          model.forecast.totals.low,
          model.forecast.totals.middle,
          model.forecast.totals.high,
        );

  const maxCounterpart = Math.max(
    1,
    ...model.applicantCounterparts.map((c) => c.sharedSetCount),
  );
  const maxOrgCounterpart = Math.max(
    1,
    ...model.organizationCounterparts.map((c) => c.sharedSetCount),
  );
  const maxContributor = Math.max(
    1,
    ...model.forecast.topContributors.map((c) => c[scenario]),
  );

  return (
    <div
      className="gd-portfolio min-h-screen"
      data-testid="godaddy-portfolio"
      data-scope-mode={model.scope.mode}
      data-motion={motionReady ? "ready" : "pending"}
    >
      <HubStandaloneChrome
        active="Competitive Landscape"
        breadcrumb={<span className="text-slate-500">GoDaddy Portfolio</span>}
      />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <header className="gd-hero gd-hero__copy relative px-5 py-7 sm:px-8" data-testid="gd-hero">
          <div className="gd-hero__orb" aria-hidden />
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9ef0d2]">
            Portfolio Intelligence Brief
          </p>
          <h1 className="gd-display mt-2 max-w-3xl text-3xl font-semibold text-white sm:text-4xl">
            GoDaddy Registry public portfolio
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#d7ebe4]/95">
            Public-source research for{" "}
            <strong>{model.focalApplicantLegalName}</strong>
            {model.scope.organizationAvailable && model.scope.organizationName
              ? ` within confirmed Organization ${model.scope.organizationName}`
              : ""}
            .
          </p>

          <div
            className="mt-5 grid gap-3 sm:grid-cols-3"
            data-testid="gd-opening-metrics"
          >
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9ef0d2]/90">
                Portfolio scale
              </p>
              <p className="gd-metric mt-1 text-2xl font-semibold text-white" data-testid="gd-stat-apps">
                {formatCount(model.composition.applicationsFiled)}
              </p>
              <p className="mt-1 text-xs text-[#d7ebe4]/85">
                applications · {formatCount(model.composition.distinctSelectedCurrentStrings)}{" "}
                distinct selected strings
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9ef0d2]/90">
                Competitive exposure
              </p>
              <p
                className="gd-metric mt-1 text-2xl font-semibold text-white"
                data-testid="gd-opening-exposure"
              >
                {model.composition.contentionOverlayAvailable
                  ? pct(model.composition.portfolioExposureShare, 1)
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-[#d7ebe4]/85" data-testid="gd-exposure-takeaway">
                {model.composition.contentionOverlayAvailable
                  ? `${formatCount(model.composition.applicationsInOfficialInitialContention)} in official initial contention · footprint ${pct(model.composition.roundFootprintShare, 1)}`
                  : "Official contention overlay unavailable — exposure not reported as zero"}
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9ef0d2]/90">
                Conditional middle DUM
              </p>
              <p
                className="gd-metric mt-1 text-2xl font-semibold text-white"
                data-testid="gd-opening-middle-dum"
              >
                {model.forecast.status === "available" && model.forecast.totals
                  ? formatCount(model.forecast.totals.middle)
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-[#d7ebe4]/85">
                {model.forecast.status === "available"
                  ? `experimental · snapshot ${model.forecast.snapshotDate ?? "—"}`
                  : "scenarios unavailable for eligible strings"}
              </p>
            </div>
          </div>

          {model.scope.limitation ? (
            <p
              className="mt-4 rounded-lg border border-amber-200/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-50"
              data-testid="gd-scope-limitation"
            >
              {model.scope.limitation}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={model.hrefs.applicantProfile}
              className="rounded-lg bg-[#9ef0d2] px-3.5 py-2 text-sm font-semibold text-[#07141f]"
              data-testid="gd-link-applicant"
            >
              Focal Applicant profile
            </Link>
            {model.hrefs.organizationProfile ? (
              <Link
                href={model.hrefs.organizationProfile}
                className="rounded-lg border border-white/25 px-3.5 py-2 text-sm font-semibold text-white"
                data-testid="gd-link-org"
              >
                Confirmed Organization
              </Link>
            ) : null}
            <Link
              href={model.hrefs.contentionGodaddy}
              className="rounded-lg border border-white/25 px-3.5 py-2 text-sm font-semibold text-white"
              data-testid="gd-link-contention"
            >
              Contention exposure
            </Link>
          </div>
        </header>

        <details
          className="gd-panel rounded-2xl border border-slate-200/80 bg-white p-5"
          data-testid="gd-identity"
        >
          <summary className="cursor-pointer list-none">
            <h2 className="gd-display text-xl font-semibold">Public portfolio identity</h2>
            <p className="mt-1 text-sm text-slate-700">
              Scope mode: <span className="font-medium">{model.scope.mode}</span>
              {" · "}
              {formatCount(model.scope.includedLegalEntities.length)} included legal entit
              {model.scope.includedLegalEntities.length === 1 ? "y" : "ies"}
              . Expand for evidence and entity list.
            </p>
          </summary>
          <p className="mt-3 text-sm text-slate-700">
            Focal Applicant is exact legal-name match. Related entities appear only through
            confirmed, publication-compatible Organization mappings — never name similarity.
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {model.scope.includedLegalEntities.map((e) => (
              <li key={e.legalName} className="flex flex-wrap items-baseline justify-between gap-2">
                <span>
                  <Link
                    href={e.profileHref}
                    className="font-semibold text-[#006a56] underline-offset-2 hover:underline"
                  >
                    {e.legalName}
                  </Link>{" "}
                  <span className="text-xs uppercase tracking-wide text-slate-500">
                    {e.role === "focal" ? "focal Applicant" : "confirmed related"}
                  </span>
                </span>
                <span className="gd-metric text-slate-700">
                  {formatCount(e.applicationCount)} applications
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Snapshot {model.applicationSnapshotId} · observed {formatDate(model.observedAt)}
            {model.scope.organizationSnapshotHash
              ? ` · org hash ${model.scope.organizationSnapshotHash.slice(0, 12)}…`
              : ""}
          </p>
        </details>

        <section
          className="gd-panel rounded-2xl border border-slate-200/80 bg-white p-5"
          data-testid="gd-composition"
        >
          <h2 className="gd-display text-xl font-semibold">Portfolio composition</h2>
          <p className="mt-1 text-sm text-slate-700">
            Selected/current strings use accepted replacement semantics. Official initial
            contention membership is distinct from current SCD contention evidence. Uncontested
            status is not an award.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["Applications filed", model.composition.applicationsFiled, "gd-stat-apps-detail"],
                [
                  "Distinct selected strings",
                  model.composition.distinctSelectedCurrentStrings,
                  "gd-stat-selected",
                ],
                [
                  "Official initial contention",
                  model.composition.applicationsInOfficialInitialContention,
                  "gd-stat-contested",
                ],
                [
                  "Official sets touched",
                  model.composition.distinctOfficialContentionSetsTouched,
                  "gd-stat-sets",
                ],
              ] as const
            ).map(([label, value, id]) => (
              <div key={id} className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="gd-metric mt-1 text-2xl font-semibold" data-testid={id}>
                  {formatCount(value)}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4" data-testid="gd-composition-graphic">
            <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
              {model.compositionSegments.map((seg, i) => (
                <div
                  key={seg.id}
                  className="gd-seg h-3"
                  style={{
                    width: `${seg.share * 100}%`,
                    backgroundColor: ["#007d65", "#0c2233", "#94a3b8", "#cbd5e1", "#64748b", "#e2e8f0"][
                      i % 6
                    ],
                  }}
                  title={`${seg.label}: ${seg.count}`}
                />
              ))}
            </div>
            <ul className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
              {model.compositionSegments.map((seg) => (
                <li key={seg.id}>
                  <span className="font-medium text-slate-800">{seg.label}</span>:{" "}
                  <span className="gd-metric">{seg.count}</span> ({pct(seg.share)})
                </li>
              ))}
            </ul>
          </div>
          <Provenance
            measure="Declared portfolio population composition"
            unit="applications / distinct selected strings"
            denominator={`${formatCount(model.composition.applicationsFiled)} applications in declared scope (${model.scope.mode})`}
            source={`Publication snapshot ${model.applicationSnapshotId}`}
            observed={formatDate(model.observedAt)}
            testId="gd-composition-provenance"
          />
          {!model.composition.awardOutcomesSupported ? (
            <p className="mt-2 text-xs text-slate-500" data-testid="gd-award-unavailable">
              Official award / launch-date outcomes are not established in the active publication
              for this portfolio — award count is not reported as zero.
            </p>
          ) : (
            <p className="mt-2 text-xs text-slate-500" data-testid="gd-award-count">
              Awarded applications (authoritative outcome fields):{" "}
              {formatCount(model.composition.awardedApplications)}
            </p>
          )}
        </section>

        <section
          className="gd-panel rounded-2xl border border-slate-200/80 bg-white p-5"
          data-testid="gd-competitive"
        >
          <h2 className="gd-display text-xl font-semibold">Competitive intelligence</h2>
          <p className="mt-1 text-sm text-slate-700">
            Shared official initial contention sets — not award probability. Applicant counterpart
            metrics stay focal-Applicant grain; Organization metrics require compatible confirmed
            Organization scope.
          </p>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div data-testid="gd-applicant-counterparts">
              <h3 className="text-sm font-semibold text-slate-900">
                Applicants sharing contention most often
              </h3>
              <ul className="mt-3 space-y-2">
                {model.applicantCounterparts.slice(0, 8).map((c) => (
                  <li key={c.name} className="text-xs">
                    <div className="flex justify-between gap-2">
                      <Link
                        href={c.drilldownHref}
                        className="truncate font-medium text-slate-800 underline-offset-2 hover:underline"
                      >
                        {c.name}
                      </Link>
                      <span className="gd-metric shrink-0 text-slate-600">
                        {c.sharedSetCount} sets · J=
                        {c.jaccard == null ? "—" : c.jaccard.toFixed(2)}
                      </span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-slate-100">
                      <div
                        className="gd-bar h-2 rounded-full bg-[#007d65]"
                        style={{ width: `${(c.sharedSetCount / maxCounterpart) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div data-testid="gd-org-counterparts">
              <h3 className="text-sm font-semibold text-slate-900">
                Confirmed Organizations sharing competition
              </h3>
              {model.organizationCounterparts.length === 0 ? (
                <p
                  className="mt-2 text-sm text-slate-600"
                  data-testid="gd-org-counterparts-unavailable"
                >
                  Confirmed Organization counterparts unavailable for this session scope.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {model.organizationCounterparts.slice(0, 8).map((c) => (
                    <li key={c.name} className="text-xs">
                      <div className="flex justify-between gap-2">
                        <Link
                          href={c.drilldownHref}
                          className="truncate font-medium text-slate-800 underline-offset-2 hover:underline"
                        >
                          {c.name}
                        </Link>
                        <span className="gd-metric shrink-0 text-slate-600">
                          {c.sharedSetCount} sets · J=
                          {c.jaccard == null ? "—" : c.jaccard.toFixed(2)}
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-slate-100">
                        <div
                          className="gd-bar h-2 rounded-full bg-[#0c2233]"
                          style={{ width: `${(c.sharedSetCount / maxOrgCounterpart) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="mt-5" data-testid="gd-largest-sets">
            <h3 className="text-sm font-semibold text-slate-900">Largest shared contention sets</h3>
            <ul className="mt-2 flex flex-wrap gap-2 text-xs">
              {model.largestContentionSets.map((s) => (
                <li key={s.setId}>
                  <Link
                    href={s.href}
                    className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800 hover:border-[#007d65]/40"
                  >
                    Set {s.setId} · {s.applicationCount} apps
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <Provenance
            measure="Counterpart frequency and Jaccard overlap on official initial contention sets"
            unit="shared sets / union of distinct set footprints"
            denominator={`Focal Applicant sets touched = ${formatCount(
              model.applicantCounterparts[0]?.focalSetCount
                ?? model.composition.distinctOfficialContentionSetsTouched,
            )}; Organization Jaccard omitted when counterpart set population is unknown`}
            source={`Publication ${model.applicationSnapshotId}; Organization pairs when available`}
            observed={formatDate(model.observedAt)}
            testId="gd-competitive-provenance"
          />
        </section>

        <section
          className="gd-panel rounded-2xl border border-slate-200/80 bg-white p-5"
          data-testid="gd-forecast"
        >
          <h2 className="gd-display text-xl font-semibold">
            Experimental portfolio registration scenarios
          </h2>
          <p className="mt-1 text-sm text-slate-700">{model.forecast.disclaimer}</p>
          {model.forecast.status !== "available" || !model.forecast.totals ? (
            <p className="mt-3 text-sm text-slate-600" data-testid="gd-forecast-unavailable">
              {model.forecast.reason}
            </p>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Scenario band">
                {(["low", "middle", "high"] as const).map((band) => (
                  <button
                    key={band}
                    type="button"
                    onClick={() => setScenario(band)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                      scenario === band
                        ? "bg-[#007d65] text-white"
                        : "border border-slate-200 bg-white text-slate-700"
                    }`}
                    data-testid={`gd-scenario-${band}`}
                    aria-pressed={scenario === band}
                  >
                    {band}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-sm text-slate-800" data-testid="gd-scenario-total">
                Conditional {scenario} portfolio DUM:{" "}
                <strong className="gd-metric text-2xl">{formatCount(scenarioTotal)}</strong>{" "}
                domain-under-management units · 4-year experimental horizon · snapshot{" "}
                {model.forecast.snapshotDate ?? "—"}.
              </p>
              <div className="mt-4 space-y-2" data-testid="gd-scenario-proportional">
                {(["low", "middle", "high"] as const).map((band) => {
                  const value = model.forecast.totals![band];
                  return (
                    <div key={band} className="text-xs">
                      <div className="mb-1 flex justify-between gap-2">
                        <span className="font-semibold uppercase tracking-wide text-slate-600">
                          {band}
                        </span>
                        <span className="gd-metric" data-testid={`gd-dum-${band}`}>
                          {formatCount(value)}
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-slate-100" role="presentation">
                        <div
                          className={`gd-bar h-3 rounded-full ${
                            band === scenario ? "bg-[#007d65]" : "bg-[#94a3b8]"
                          }`}
                          style={{ width: `${(value / maxScenario) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-slate-700" data-testid="gd-forecast-coverage">
                Coverage: {formatCount(model.forecast.estimatedStringCount)} estimated /{" "}
                {formatCount(model.forecast.eligibleDistinctStrings)} eligible distinct selected
                strings ({formatCount(model.forecast.unestimatedStringCount)} unestimated —
                unknown, not zero; {formatCount(model.forecast.ineligibleStringCount)} ineligible).
                Current SCD contested middle share {pct(model.forecast.contestedMiddleShare)};
                uncontested {pct(model.forecast.uncontestedMiddleShare)}; unknown contention{" "}
                {pct(model.forecast.unknownContentionMiddleShare)}. Forecast-snapshot contested
                middle share {pct(model.forecast.forecastSnapshotContestedMiddleShare)} (catalog
                flag; separate from current SCD evidence).
              </p>
              <p className="mt-2 text-xs text-slate-500" data-testid="gd-contributor-band-note">
                Contributor bars use the <strong>{scenario}</strong> scenario band (same selection
                as the conditional total above).
              </p>
              <ul className="mt-3 space-y-2" data-testid="gd-forecast-contributors">
                {model.forecast.topContributors.map((c) => (
                  <li key={c.stringLabel} className="text-xs">
                    <div className="flex justify-between gap-2">
                      {c.forecastHref ? (
                        <Link
                          href={c.forecastHref}
                          className="font-semibold text-[#006a56] underline-offset-2 hover:underline"
                        >
                          .{c.stringLabel}
                        </Link>
                      ) : (
                        <span className="font-semibold text-slate-800">.{c.stringLabel}</span>
                      )}
                      <span className="gd-metric">
                        {formatCount(c[scenario])} · {pct(c.shareOfMiddle)} of middle
                      </span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-slate-100">
                      <div
                        className="gd-bar h-2 rounded-full bg-[#007d65]"
                        style={{ width: `${(c[scenario] / maxContributor) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <Provenance
                measure="Sum of per-string Adjusted V2 estimated DUM across distinct eligible selected/current strings"
                unit="domain-under-management (experimental ~4-year)"
                denominator={`${formatCount(model.forecast.estimatedStringCount)} estimated strings (missing/ineligible excluded, not zeroed)`}
                source={`${model.forecast.measuredDemandSourceId ?? "Adjusted V2"} · ${model.forecast.snapshotDate ?? "snapshot unknown"}`}
                observed={formatDate(model.forecast.snapshotDate)}
                testId="gd-forecast-provenance"
              />
            </>
          )}
        </section>

        <section
          className="gd-panel rounded-2xl border border-slate-200/80 bg-white p-5"
          data-testid="gd-changes"
        >
          <h2 className="gd-display text-xl font-semibold">Recent public monitoring</h2>
          <p className="mt-1 text-sm text-slate-700">
            {model.changeIntel.primaryMessage
              ?? "Change Intelligence freshness is unavailable in this session."}
          </p>
          <p className="mt-2 text-xs">
            <Link
              href={model.changeIntel.changesHref}
              className="font-semibold text-[#006a56] underline"
              data-testid="gd-changes-link"
            >
              Open Change Intelligence filtered to Registry Services, LLC
            </Link>
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            Detected changes are not automatically portfolio outcomes. Freshness state:{" "}
            {model.changeIntel.freshnessState ?? "unknown"}.
          </p>
        </section>

        <section
          className="gd-panel rounded-2xl border border-slate-200/80 bg-white p-5"
          data-testid="gd-explorer"
        >
          <h2 className="gd-display text-xl font-semibold">Portfolio explorer</h2>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by string, applicant, or application id"
              className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm"
              data-testid="gd-explorer-search"
              aria-label="Filter portfolio rows"
            />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={contentionOnly}
                onChange={(e) => setContentionOnly(e.target.checked)}
                data-testid="gd-explorer-contention-only"
              />
              Official initial contention only
            </label>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-xs" data-testid="gd-explorer-table">
              <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Selected string</th>
                  <th className="py-2 pr-3">Applicant</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Contention</th>
                  <th className="py-2 pr-3">Competitors</th>
                  <th className="py-2 pr-3">Forecast</th>
                  <th className="py-2">Links</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.slice(0, 80).map((row) => (
                  <tr key={row.applicationId} className="border-b border-slate-100">
                    <td className="py-2 pr-3 font-medium text-slate-900">
                      .{row.selectedCurrentString}
                      {row.replacementContext ? (
                        <span className="mt-0.5 block font-normal text-slate-500">
                          {row.replacementContext}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 pr-3">{row.applicantLegalName}</td>
                    <td className="py-2 pr-3">{row.applicationStatus ?? "—"}</td>
                    <td className="py-2 pr-3">
                      {row.inInitialContention ? "initial" : "—"} / {row.scdContentionStatus}
                    </td>
                    <td className="gd-metric py-2 pr-3">{row.competitorCount}</td>
                    <td className="py-2 pr-3">
                      {row.forecastStatus}
                      {row.estimatedDumMiddle != null ? (
                        <span className="gd-metric block">
                          {formatCount(row.estimatedDumMiddle)}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2">
                      <span className="flex flex-wrap gap-2">
                        <Link href={row.exploreHref} className="text-[#006a56] underline">
                          App
                        </Link>
                        {row.contentionSetHref ? (
                          <Link href={row.contentionSetHref} className="text-[#006a56] underline">
                            Set
                          </Link>
                        ) : null}
                        {row.forecastHref ? (
                          <Link href={row.forecastHref} className="text-[#006a56] underline">
                            Forecast
                          </Link>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Showing {Math.min(80, filteredRows.length)} of {filteredRows.length} filtered rows (
            {model.explorerRows.length} total). Quiet table — details live in linked research
            surfaces.
          </p>
        </section>
      </main>
    </div>
  );
}

export function GodaddyPortfolioUnavailable({ reason }: { reason: string }) {
  return (
    <div className="gd-portfolio min-h-screen" data-testid="godaddy-portfolio-unavailable">
      <HubStandaloneChrome active="Competitive Landscape" breadcrumb="GoDaddy Portfolio" />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="gd-display text-2xl font-semibold">GoDaddy Portfolio unavailable</h1>
        <p className="mt-2 text-sm text-slate-700">{reason}</p>
        <p className="mt-4 text-sm">
          <Link href="/contention?view=godaddy" className="font-semibold text-[#006a56] underline">
            Open Contention · GoDaddy exposure
          </Link>
        </p>
      </main>
    </div>
  );
}
