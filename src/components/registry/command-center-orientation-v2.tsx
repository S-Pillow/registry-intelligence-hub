"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";
import type { ClaimActualityState } from "@/reveal-day-2026/claim-actuality";
import {
  buildCommandCenterIntelligenceV2,
  type CommandCenterIntelligenceV2,
  type CrossRoundDeltaVm,
} from "@/lib/command-center-intelligence-v2";
import { CommandCenterRecentChangesCard } from "@/components/registry/changes-content";
import { CommandCenterIntelligencePulse } from "@/components/registry/command-center-intelligence-pulse";
import type {
  ChangeIntelFeedState,
  ChangeIntelFreshnessAssessment,
  ChangeIntelPresentationFeedState,
} from "@/change-intel/types";
import { buildCommandCenterInsights } from "@/lib/command-center-insights";
import { crossRoundStructuralHref } from "@/lib/cross-round-structural-intelligence";
import { historicalCohortsHref } from "@/lib/historical-cohort-intelligence";
import type { RegistryMarketOverviewModel } from "@/lib/market-baseline-ui";
import type { OrganizationConcentrationModel } from "@/lib/organization-concentration";
import {
  buildObservatoryCompetitiveMetrics,
  formatCoveragePercent,
} from "@/lib/command-center-observatory-metrics";
import type {
  CommandCenterMarketCatalogView,
  CommandCenterOrgConcentrationView,
} from "@/lib/command-center-catalog-views";
import { marketOverviewFromCatalogView } from "@/lib/command-center-catalog-views";
import { CommandCenterNamespaceGraphic } from "@/components/registry/command-center-namespace-graphic";
import { CommandCenterGtldSearch } from "@/components/registry/command-center-gtld-search";
import { CommandCenterCompetitiveWorkspace } from "@/components/registry/command-center-competitive-workspace";
import { forecastOverviewHref } from "@/lib/forecast-routes";
import "@/components/registry/command-center-observatory.css";

function freshnessFromFeed(
  feed: ChangeIntelFeedState | ChangeIntelPresentationFeedState,
): ChangeIntelFreshnessAssessment | null {
  if ("freshness" in feed && feed.freshness) return feed.freshness;
  return null;
}

function formatCount(n: number | string | null | undefined): string {
  if (n == null) return "—";
  if (typeof n === "string") return n;
  return n.toLocaleString("en-US");
}

function relativeChangeLabel(comparison: CrossRoundDeltaVm): string | null {
  if (comparison.baseline2012 <= 0) return null;
  const rel = (comparison.difference / comparison.baseline2012) * 100;
  const sign = rel > 0 ? "+" : "";
  return `${sign}${rel.toFixed(1)}% vs 2012`;
}

function CrossRoundCard({
  title,
  comparison,
  testIdPrefix,
}: {
  title: string;
  comparison: CrossRoundDeltaVm;
  testIdPrefix: string;
}) {
  const direction =
    comparison.difference === 0 ? "unchanged" : comparison.difference < 0 ? "down" : "up";
  const relative = relativeChangeLabel(comparison);
  return (
    <article
      className="rounded-xl border border-slate-200/80 bg-white/90 p-5"
      data-testid={`${testIdPrefix}-card`}
    >
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center sm:text-left">
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-slate-500">2012</dt>
          <dd
            className="rih-obs-metric mt-1 text-2xl font-semibold text-slate-900"
            data-testid={`${testIdPrefix}-2012`}
          >
            {comparison.baseline2012}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-slate-500">2026</dt>
          <dd
            className="rih-obs-metric mt-1 text-2xl font-semibold text-slate-900"
            data-testid={`${testIdPrefix}-2026`}
          >
            {comparison.active2026}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-slate-500">Change</dt>
          <dd
            className="rih-obs-metric mt-1 text-2xl font-semibold text-slate-800"
            data-testid={`${testIdPrefix}-delta`}
            data-direction={direction}
            data-delta-style="neutral"
          >
            {comparison.difference > 0 ? `+${comparison.difference}` : comparison.difference}
          </dd>
        </div>
      </dl>
      {relative ? (
        <p className="mt-2 text-xs font-medium text-slate-700" data-testid={`${testIdPrefix}-relative`}>
          {relative}
        </p>
      ) : null}
      <p className="mt-2 text-xs leading-5 text-slate-600" data-testid={`${testIdPrefix}-limitation`}>
        {comparison.limitationLabel}
      </p>
    </article>
  );
}

function ObservatoryHero({
  intelligence,
  document,
  marketOverview,
  changeFeed,
}: {
  intelligence: CommandCenterIntelligenceV2;
  document: RegistryApplicationsDocumentV2;
  marketOverview?: RegistryMarketOverviewModel | null;
  changeFeed: ChangeIntelFeedState | ChangeIntelPresentationFeedState;
}) {
  const { coverage } = intelligence;
  const coveragePct = formatCoveragePercent(
    coverage.observedApplicationRecords,
    coverage.officialApplications,
  );
  const freshness = freshnessFromFeed(changeFeed);
  const marketReady = marketOverview?.status === "READY";
  const topMarket = marketReady ? marketOverview.domainBaseRanking[0] ?? null : null;

  return (
    <header className="rih-obs-hero px-5 py-6 sm:px-7 sm:py-7" data-testid="cc-obs-hero">
      <div className="rih-obs-hero__grid" aria-hidden />
      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
        <div className="rih-obs-hero__copy space-y-4">
          <p className="rih-obs-brand text-sm font-semibold text-[#9ef0d2]" data-testid="cc-obs-brand">
            Registry Intelligence Hub
          </p>
          <h1 className="rih-obs-headline text-3xl font-semibold text-white sm:text-4xl lg:text-[2.65rem]">
            Understand the next domain namespace.
          </h1>
          <p className="max-w-xl text-sm leading-6 text-[#d7ebe4]/92">
            RIH connects public application records, competitive relationships, registration
            scenarios, and registry market evidence — so investigators can see what the published
            record actually shows.
          </p>

          <CommandCenterGtldSearch document={document} marketOverview={marketOverview} />

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/explore"
              className="inline-flex items-center rounded-lg bg-[#9ef0d2] px-3.5 py-2 text-sm font-semibold text-[#07141f] hover:bg-[#b7f6df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ef0d2]"
              data-testid="cc-obs-hero-explore"
            >
              Start researching
            </Link>
            <Link
              href="/competitive-landscape"
              className="inline-flex items-center rounded-lg border border-white/25 px-3.5 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              data-testid="cc-obs-hero-landscape"
            >
              Competitive Landscape
            </Link>
          </div>
        </div>

        <div className="space-y-3">
          <CommandCenterNamespaceGraphic />
          <p className="text-[11px] leading-4 text-white/45" data-testid="cc-obs-graphic-caption">
            Illustrative namespace geometry — not live DNS traffic or measured market flows.
          </p>
          <aside
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-3 text-xs leading-5 text-[#d7ebe4]/95"
            data-testid="cc-obs-hero-evidence"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9ef0d2]/90">
              Evidence now
            </p>
            <p className="mt-1.5" data-testid="cc-obs-hero-coverage-story">
              Represented coverage{" "}
              <strong className="rih-obs-metric text-white">{coveragePct}</strong> (
              <span className="rih-obs-metric">
                {formatCount(coverage.observedApplicationRecords)}
              </span>{" "}
              of{" "}
              <span className="rih-obs-metric">{formatCount(coverage.officialApplications)}</span>
              ).{" "}
              {coverage.knownExcludedCount === 1
                ? "One administrative-check Application sits outside the normal list/export."
                : `${coverage.knownExcludedCount} records sit outside the normal list/export.`}
            </p>
            {marketReady && topMarket ? (
              <p className="mt-1.5" data-testid="cc-obs-hero-market-story">
                Registry Market ({marketOverview.sourcePeriodLabel}): largest domain base among
                published TLDs is{" "}
                <Link href={topMarket.href} className="font-semibold text-[#9ef0d2] underline-offset-2 hover:underline">
                  {topMarket.displayLabel}
                </Link>{" "}
                ({topMarket.totalDomains.toLocaleString("en-US")} domains). Monthly reports — not
                real-time telemetry.
              </p>
            ) : (
              <p className="mt-1.5 text-white/55" data-testid="cc-obs-hero-market-unavailable">
                Registry Market catalog unavailable for this session.
              </p>
            )}
            <p className="mt-1.5" data-testid="cc-obs-hero-change-story">
              {freshness
                ? freshness.primaryMessage
                : changeFeed.initialized
                  ? "Public change monitoring is initialized — inspect /changes for the latest successful check."
                  : "Public change monitoring is not initialized in this session."}
            </p>
          </aside>
        </div>
      </div>
    </header>
  );
}

function AttentionStrip({
  intelligence,
  changeFeed,
  godaddyUniqueContentionSets,
}: {
  intelligence: CommandCenterIntelligenceV2;
  changeFeed: ChangeIntelFeedState | ChangeIntelPresentationFeedState;
  godaddyUniqueContentionSets: number | null;
}) {
  const { coverage } = intelligence;
  const latest = changeFeed.initialized ? changeFeed.latestDiff : null;
  const changeCount =
    latest && !latest.semanticUnchanged ? latest.changes.length : changeFeed.initialized ? 0 : null;
  const freshness = freshnessFromFeed(changeFeed);

  return (
    <section
      aria-labelledby="cc-attention-heading"
      data-testid="cc-section-attention"
      className="rounded-xl border border-slate-200/80 bg-white px-4 py-3"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">Attention</p>
          <h2 id="cc-attention-heading" className="mt-1 text-lg font-bold tracking-tight">
            What deserves attention
          </h2>
        </div>
        <p className="text-[11px] text-slate-500">Deterministic signals only</p>
      </header>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3" data-testid="cc-attention-signals">
        <li
          className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2"
          data-testid="cc-attention-godaddy"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            GoDaddy contention footprint
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
            {godaddyUniqueContentionSets != null ? (
              <>
                <span data-testid="cc-attention-godaddy-sets">{godaddyUniqueContentionSets}</span>{" "}
                official initial contention sets
              </>
            ) : (
              <span data-testid="cc-attention-godaddy-unavailable">Unavailable</span>
            )}
          </p>
        </li>
        <li
          className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2"
          data-testid="cc-attention-changes"
          data-freshness-state={freshness?.state}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Public change monitoring
          </p>
          <p className="mt-1 text-sm text-slate-800">
            {freshness ? (
              <span data-testid={`cc-attention-changes-${freshness.state}`}>
                {freshness.primaryMessage}
              </span>
            ) : !changeFeed.initialized ? (
              <span data-testid="cc-attention-changes-uninitialized">
                Change monitoring not initialized
              </span>
            ) : changeCount === 0 ? (
              <span data-testid="cc-attention-changes-none">
                No public changes found in the latest successful check
              </span>
            ) : (
              <span data-testid="cc-attention-changes-count">
                {changeCount} meaningful change{changeCount === 1 ? "" : "s"} in the latest successful
                check
              </span>
            )}
          </p>
          {freshness?.secondaryMessage ? (
            <p className="mt-1 text-xs text-slate-600" data-testid="cc-attention-changes-secondary">
              {freshness.secondaryMessage}
            </p>
          ) : null}
          {changeFeed.initialized ? (
            <p className="mt-1 text-xs">
              <Link
                href="/changes"
                className="font-semibold text-[#006a56] underline-offset-2 hover:underline"
                data-testid="cc-attention-changes-link"
              >
                View changes
              </Link>
            </p>
          ) : null}
        </li>
        <li
          className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2"
          data-testid="cc-attention-coverage"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Coverage exception
          </p>
          <p className="mt-1 text-sm text-slate-800">
            <span data-testid="cc-attention-coverage-observed">
              {coverage.observedApplicationRecords}
            </span>{" "}
            represented Application rows /{" "}
            <span data-testid="cc-attention-coverage-official">
              {coverage.officialApplications}
            </span>{" "}
            official Applications
          </p>
          <p className="mt-1 text-xs text-slate-600" data-testid="cc-attention-coverage-excluded">
            {coverage.knownExcludedCount === 1
              ? "1 administrative-check Application outside the normal list/export"
              : `${coverage.knownExcludedCount} records outside the normal list/export`}
          </p>
        </li>
      </ul>
    </section>
  );
}

function ResearchDestinations({
  marketOverview,
}: {
  marketOverview?: RegistryMarketOverviewModel | null;
}) {
  const marketPeriod =
    marketOverview?.status === "READY" ? marketOverview.sourcePeriodLabel : null;
  const topMarket =
    marketOverview?.status === "READY" ? marketOverview.domainBaseRanking[0] ?? null : null;

  const questions = [
    {
      q: "Which applicants have the largest portfolios?",
      href: "/competitive-landscape",
      testId: "cc-obs-q-applicants",
    },
    {
      q: "Which proposed strings face the strongest competition?",
      href: "/contention",
      testId: "cc-obs-q-contention",
    },
    {
      q: "Where is GoDaddy Registry competing?",
      href: "/contention?view=godaddy",
      testId: "cc-obs-q-godaddy",
    },
    {
      q: "Which proposed strings have the largest experimental registration scenarios?",
      href: forecastOverviewHref(),
      testId: "cc-obs-q-forecast",
    },
    {
      q: "How has participation changed since 2012?",
      href: crossRoundStructuralHref(),
      testId: "cc-obs-q-cross-round",
    },
    {
      q: "Which existing TLDs have the largest registered domain bases?",
      href: "/market",
      testId: "cc-obs-q-market",
      note:
        topMarket && marketPeriod
          ? `Leading in ${marketPeriod}: ${topMarket.displayLabel} (${topMarket.totalDomains.toLocaleString("en-US")} domains). Monthly Registry Reports — not real-time telemetry.`
          : marketOverview?.status === "READY"
            ? `Registry Market reporting period: ${marketPeriod ?? "available"}.`
            : "Registry Market catalog unavailable for this session.",
    },
    {
      q: "What changed in the latest public monitoring check?",
      href: "/changes",
      testId: "cc-obs-q-changes",
    },
  ] as const;

  return (
    <section
      aria-labelledby="cc-obs-research-heading"
      className="rih-obs-quiet rounded-2xl border border-slate-200/70 px-5 py-5"
      data-testid="cc-obs-research-destinations"
    >
      <header className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">Investigate</p>
        <h2
          id="cc-obs-research-heading"
          className="rih-obs-headline mt-2 text-2xl font-semibold tracking-tight text-slate-950"
        >
          Questions the published record can answer
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          Every destination below opens a supported research surface — no placeholders.
        </p>
      </header>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {questions.map((item) => (
          <li key={item.testId}>
            <Link
              href={item.href}
              className="block rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm font-medium text-slate-900 transition hover:border-[#007d65]/40 hover:bg-[#f4fbf8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65]"
              data-testid={item.testId}
            >
              {item.q}
              {"note" in item && item.note ? (
                <span className="mt-1 block text-xs font-normal text-slate-600">{item.note}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-slate-600">
        External toolkit:{" "}
        <a
          href="https://forgeforward.app/tools"
          className="font-semibold text-[#006a56] underline-offset-2 hover:underline"
          rel="noopener noreferrer"
          target="_blank"
          data-testid="cc-obs-forge-toolkit"
        >
          forgeforward.app/tools
        </a>
      </p>
    </section>
  );
}

function IntelligenceSections({
  intelligence,
  changeFeed,
  godaddyUniqueContentionSets,
  competitiveMetrics,
  marketOverview,
  document,
}: {
  intelligence: CommandCenterIntelligenceV2;
  changeFeed: ChangeIntelFeedState | ChangeIntelPresentationFeedState;
  godaddyUniqueContentionSets: number | null;
  competitiveMetrics: ReturnType<typeof buildObservatoryCompetitiveMetrics>;
  marketOverview?: RegistryMarketOverviewModel | null;
  document: RegistryApplicationsDocumentV2;
}) {
  const { roundPosture, crossRound, competitiveStructure, roundComposition, coverage, drilldown } =
    intelligence;
  const pulseInsights = buildCommandCenterInsights({
    intelligence,
    godaddyUniqueContentionSets,
  });
  const coveragePct = formatCoveragePercent(
    coverage.observedApplicationRecords,
    coverage.officialApplications,
  );

  return (
    <div className="space-y-8" data-testid="command-center-intelligence-v2">
      {/* Section 1 — Round posture */}
      <section aria-labelledby="cc-round-posture-heading" data-testid="cc-section-round-posture">
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
            Round posture
          </p>
          <h1
            id="cc-round-posture-heading"
            className="rih-obs-headline mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
          >
            2026 round at a glance
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Official ICANN aggregates anchor round posture. RIH coverage is disclosed separately and
            is not the official round total.
          </p>
        </header>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Official applications
            </p>
            <p className="rih-obs-metric mt-2 text-3xl font-semibold" data-testid="cc-v2-official-apps">
              {roundPosture.officialApplications}
            </p>
            <p className="mt-1 text-xs text-slate-600">Official aggregate · not observed rows</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Official applicants
            </p>
            <p
              className="rih-obs-metric mt-2 text-3xl font-semibold"
              data-testid="cc-v2-official-applicants"
            >
              {roundPosture.officialApplicants}
            </p>
            <p className="mt-1 text-xs text-slate-600">Applicant ≠ Organization</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Official initial contention sets
            </p>
            <p
              className="rih-obs-metric mt-2 text-3xl font-semibold"
              data-testid="cc-v2-contention-sets"
            >
              {roundPosture.officialContentionSets ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate-600">Official initial contention</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Official initial memberships
            </p>
            <p
              className="rih-obs-metric mt-2 text-3xl font-semibold"
              data-testid="cc-v2-contention-memberships"
            >
              {roundPosture.officialContentionMemberships ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate-600">Joined official memberships</p>
          </div>
        </div>
      </section>

      <CommandCenterIntelligencePulse insights={pulseInsights} />

      <AttentionStrip
        intelligence={intelligence}
        changeFeed={changeFeed}
        godaddyUniqueContentionSets={godaddyUniqueContentionSets}
      />

      <CommandCenterRecentChangesCard feed={changeFeed} />

      <CommandCenterCompetitiveWorkspace
        intelligence={intelligence}
        metrics={competitiveMetrics}
        document={document}
      />

      {/* Cross-round */}
      <section aria-labelledby="cc-cross-round-heading" data-testid="cc-section-cross-round">
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
            Structural change
          </p>
          <h2
            id="cc-cross-round-heading"
            className="rih-obs-headline mt-2 text-2xl font-semibold tracking-tight"
          >
            What changed since 2012
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Only currently defensible Reveal Day comparisons. Community, Geographic, unique strings,
            contention sets, and organization identity remain blocked.
          </p>
        </header>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {crossRound.applications ? (
            <CrossRoundCard
              title="Applications"
              comparison={crossRound.applications}
              testIdPrefix="cc-v2-cross-apps"
            />
          ) : null}
          {crossRound.idn ? (
            <CrossRoundCard
              title="IDN applications"
              comparison={crossRound.idn}
              testIdPrefix="cc-v2-cross-idn"
            />
          ) : null}
        </div>
        {crossRound.applications || crossRound.idn ? (
          <p className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              href={crossRoundStructuralHref()}
              className="inline-flex items-center rounded-lg bg-[#007d65] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#006a56] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65]"
              data-testid="cc-v2-explore-cross-round"
            >
              Explore 2012 vs 2026
            </Link>
            <Link
              href={historicalCohortsHref()}
              className="inline-flex items-center text-sm font-semibold text-[#006a56] underline-offset-2 hover:underline"
              data-testid="cc-v2-explore-historical-cohorts"
            >
              Explore 2012 Applicant structure
            </Link>
          </p>
        ) : null}
        <ul className="sr-only" data-testid="cc-v2-omitted-blocked-cross-round">
          {crossRound.omittedBlocked.map((id) => (
            <li key={id}>{id}</li>
          ))}
        </ul>
      </section>

      {/* Competitive structure */}
      <section aria-labelledby="cc-contention-heading" data-testid="cc-section-contention">
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
            Competitive structure
          </p>
          <h2 id="cc-contention-heading" className="mt-2 text-2xl font-semibold tracking-tight">
            Official initial contention
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Based on ICANN&apos;s official initial contention publication.
          </p>
        </header>

        {competitiveStructure.status === "available" ? (
          <div className="mt-5 space-y-4" data-testid="cc-v2-contention-available">
            <div className="rounded-xl border border-[#007d65]/30 bg-white p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                    Official initial contention sets
                  </p>
                  <p
                    className="rih-obs-metric mt-2 text-4xl font-semibold"
                    data-testid="cc-v2-contention-sets-hero"
                  >
                    {competitiveStructure.setCount}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                    Official initial memberships
                  </p>
                  <p
                    className="rih-obs-metric mt-2 text-4xl font-semibold"
                    data-testid="cc-v2-contention-memberships-hero"
                  >
                    {competitiveStructure.membershipCount}
                  </p>
                </div>
              </div>
              <p
                className="mt-4 text-xs leading-5 text-slate-600"
                data-testid="cc-v2-contention-may-change"
              >
                Reveal Day contention state can change as the program progresses. This is the
                official initial contention snapshot, not a live lifecycle forecast.
              </p>
              <p className="mt-2 text-xs text-slate-600" data-testid="cc-v2-contention-not-exact-string">
                Based on ICANN&apos;s official initial contention publication. Source organization
                name on that publication is not a confirmed Organization mapping.
              </p>
            </div>

            {competitiveStructure.largestSetSize != null ? (
              <div
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-4"
                data-testid="cc-v2-contention-set-sizes"
              >
                <p className="text-sm font-semibold text-slate-900">
                  How crowded are the contention sets?
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  ICANN groups competing Applications into contention sets. A larger Application
                  count means more Applications in that competition group — not necessarily that
                  many distinct Applicants.
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Largest contention set:{" "}
                  <span data-testid="cc-v2-contention-largest-set">
                    {competitiveStructure.largestSetSize}
                  </span>{" "}
                  competing Applications
                </p>
                {competitiveStructure.setSizeDistribution.length > 0 ? (
                  <ul
                    className="mt-3 flex flex-wrap gap-2"
                    aria-label="Contention Application-count distribution"
                  >
                    {competitiveStructure.setSizeDistribution.slice(0, 8).map((row) => (
                      <li
                        key={row.size}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                      >
                        {row.size} Applications · {row.setCount} set
                        {row.setCount === 1 ? "" : "s"}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="mt-3 text-xs">
                  <Link
                    href="/contention"
                    className="font-semibold text-[#006a56] underline"
                    data-testid="cc-v2-inspect-contention-sets"
                  >
                    Inspect actual sets on Contention
                  </Link>
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <div
            className="mt-5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-700"
            data-testid="cc-v2-contention-unavailable"
          >
            <p className="font-semibold">Official initial contention unavailable</p>
            <p className="mt-1 text-xs leading-5">{competitiveStructure.reason}</p>
            <p className="mt-2 text-xs text-slate-600">
              Application round posture remains active. Contention is unavailable independently and
              is not inferred from applied-string grouping.
            </p>
          </div>
        )}
      </section>

      {roundComposition ? (
        <section aria-labelledby="cc-composition-heading" data-testid="cc-section-composition">
          <header className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
              Round composition
            </p>
            <h2 id="cc-composition-heading" className="mt-1 text-xl font-semibold tracking-tight">
              Published application characteristics
            </h2>
            <p className="mt-1 text-sm leading-5 text-slate-700">
              Designation and relationship orientation — not industries, sectors, or market
              categories.
            </p>
          </header>
          <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ["idn", roundComposition.idn, "cc-v2-composition-idn"],
                ["brand", roundComposition.brand, "cc-v2-composition-brand"],
                ["community", roundComposition.community, "cc-v2-composition-community"],
                ["geographic", roundComposition.geographic, "cc-v2-composition-geographic"],
                ["variants", roundComposition.variants, "cc-v2-composition-variants"],
                ["replacements", roundComposition.replacements, "cc-v2-composition-replacements"],
              ] as const
            ).map(([key, item, testId]) => (
              <div
                key={key}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                data-testid={testId}
              >
                <dt className="text-[11px] font-medium text-slate-600">{item.label}</dt>
                <dd className="rih-obs-metric mt-0.5 text-xl font-semibold">{item.value}</dd>
                {"selfIdentified" in item && item.selfIdentified ? (
                  <p
                    className="mt-0.5 text-[11px] text-slate-500"
                    data-testid="cc-v2-geo-self-identified"
                  >
                    Self-identified Geographic designation
                  </p>
                ) : null}
                {"relationshipGrain" in item && item.relationshipGrain ? (
                  <p
                    className="mt-0.5 text-[11px] text-slate-500"
                    data-testid="cc-v2-replacement-relationship-grain"
                  >
                    Relationship grain — not extra applications
                  </p>
                ) : null}
                {"orientationOnly" in item && item.orientationOnly ? (
                  <p className="mt-0.5 text-[11px] text-slate-500">2026 orientation only</p>
                ) : null}
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <ResearchDestinations marketOverview={marketOverview} />

      <section aria-labelledby="cc-coverage-heading" data-testid="cc-section-coverage">
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">Coverage</p>
          <h2 id="cc-coverage-heading" className="mt-1 text-xl font-semibold tracking-tight">
            What RIH currently represents
          </h2>
        </header>
        <div
          className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-800"
          data-testid="cc-v2-coverage-panel"
        >
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm">
            <li>
              Official applications:{" "}
              <strong data-testid="cc-v2-coverage-official">{coverage.officialApplications}</strong>
            </li>
            <li>
              Application rows represented:{" "}
              <strong data-testid="cc-v2-coverage-observed">
                {coverage.observedApplicationRecords}
              </strong>
              <span className="text-slate-600"> — coverage context only</span>
            </li>
            <li>
              Coverage:{" "}
              <strong data-testid="cc-v2-coverage-completeness">{coverage.completeness}</strong>
              <span className="ml-2 rih-obs-metric text-slate-600" data-testid="cc-obs-coverage-pct">
                {coveragePct} ({formatCount(coverage.observedApplicationRecords)} /{" "}
                {formatCount(coverage.officialApplications)})
              </span>
            </li>
            <li data-testid="cc-v2-coverage-excluded">
              Known excluded:{" "}
              {coverage.knownExcludedCount === 1
                ? "one administrative-check record"
                : `${coverage.knownExcludedCount} records`}{" "}
              (not a normal Application row)
            </li>
          </ul>
          <p className="mt-2 text-xs">
            <Link
              href={coverage.dataHealthHref}
              className="font-semibold text-[#006a56] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65]"
              data-testid="cc-v2-data-health-link"
            >
              Data &amp; methodology
            </Link>
          </p>
        </div>

        <nav
          className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2"
          aria-label="Evidence drilldown"
          data-testid="cc-v2-drilldown"
        >
          <Link
            href="/competitive-landscape"
            className="inline-flex items-center rounded-lg bg-[#007d65] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#006a56] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65]"
            data-testid="cc-v2-competitive-landscape-cta"
            data-cta-priority="primary"
          >
            Open Competitive Landscape
          </Link>
          <Link
            href={drilldown.exploreApplicationsHref}
            className="text-sm font-semibold text-slate-700 underline-offset-2 hover:underline"
            data-testid="cc-v2-explore-applications-cta"
            data-cta-priority="secondary"
          >
            Explore applications
          </Link>
          <Link
            href={drilldown.exploreContentionHref}
            className="text-sm font-semibold text-slate-700 underline-offset-2 hover:underline"
            data-testid="cc-v2-contention-cta"
            data-cta-priority="secondary"
          >
            Explore contention
          </Link>
        </nav>
      </section>
    </div>
  );
}

/**
 * Namespace Intelligence Observatory — Command Center for active 2.x (VI-03).
 */
export function CommandCenterOrientationV2({
  document,
  claimActuality,
  changeFeed = { initialized: false },
  godaddyUniqueContentionSets = null,
  marketOverview = null,
  marketCatalog = null,
  organizationConcentration = null,
  organizationConcentrationView = null,
}: {
  document: RegistryApplicationsDocumentV2;
  claimActuality: ClaimActualityState;
  changeFeed?: ChangeIntelFeedState | ChangeIntelPresentationFeedState;
  /** Accepted GoDaddy unique official initial contention set count (attention strip). */
  godaddyUniqueContentionSets?: number | null;
  marketOverview?: RegistryMarketOverviewModel | null;
  marketCatalog?: CommandCenterMarketCatalogView | null;
  organizationConcentration?: OrganizationConcentrationModel | null;
  organizationConcentrationView?: CommandCenterOrgConcentrationView | null;
}) {
  const resolvedMarket = useMemo(
    () => marketOverviewFromCatalogView(marketCatalog) ?? marketOverview,
    [marketCatalog, marketOverview],
  );

  const intelligence = useMemo(
    () => buildCommandCenterIntelligenceV2({ document, claimActuality }),
    [document, claimActuality],
  );
  const competitiveMetrics = useMemo(
    () =>
      buildObservatoryCompetitiveMetrics({
        document,
        intelligence,
        godaddyUniqueContentionSets,
        organizationConcentration,
        organizationConcentrationView,
      }),
    [
      document,
      intelligence,
      godaddyUniqueContentionSets,
      organizationConcentration,
      organizationConcentrationView,
    ],
  );

  const [motionReady, setMotionReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMotionReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section
      data-testid="command-center-orientation-v2"
      className="rih-observatory space-y-6"
      data-motion={motionReady ? "ready" : "pending"}
    >
      <ObservatoryHero
        intelligence={intelligence}
        document={document}
        marketOverview={resolvedMarket}
        changeFeed={changeFeed}
      />
      <IntelligenceSections
        intelligence={intelligence}
        changeFeed={changeFeed}
        godaddyUniqueContentionSets={godaddyUniqueContentionSets}
        competitiveMetrics={competitiveMetrics}
        marketOverview={resolvedMarket}
        document={document}
      />
    </section>
  );
}
