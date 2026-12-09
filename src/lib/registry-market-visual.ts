/**
 * VI-05 Registry Market visual intelligence — derived from accepted overview/detail models.
 */

import type {
  RegistryMarketDetailModel,
  RegistryMarketOverviewModel,
} from "@/lib/market-baseline-ui";

function roundShare(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export type MarketConcentrationVisual = {
  status: "available" | "unavailable";
  reason: string | null;
  reportingPeriod: string | null;
  reportingPeriodLabel: string | null;
  availableReportCount: number;
  missingReportCount: number;
  tldCountInPublication: number;
  /** Sum of reported domain bases for available reports only (missing ≠ 0). */
  totalRepresentedReportedDomains: number;
  topFiveShare: number | null;
  topTenShare: number | null;
  ranked: Array<{
    rank: number;
    tldAsciiLabel: string;
    displayLabel: string;
    href: string;
    totalDomains: number;
    shareOfRepresented: number;
    cumulativeShare: number;
  }>;
  measure: string;
  denominatorLabel: string;
  source: string;
};

export type MarketMovementVisual = {
  status: "available" | "unavailable";
  reason: string | null;
  reportingPeriodLabel: string | null;
  rows: Array<{
    rank: number;
    tldAsciiLabel: string;
    displayLabel: string;
    href: string;
    totalDomains: number;
    monthOverMonthGrowth: number;
    /** Approximate absolute change from MoM ratio × current base when ratio is finite. */
    approximateAbsoluteChange: number | null;
  }>;
  measure: string;
  denominatorLabel: string;
  source: string;
};

export type MarketHistorySeriesPoint = {
  reportingPeriod: string;
  periodLabel: string;
  totalDomains: number;
};

export type MarketHistoryVisual = {
  status: "available" | "insufficient" | "unavailable";
  reason: string | null;
  points: MarketHistorySeriesPoint[];
  maxDomains: number;
  measure: string;
  source: string;
};

/**
 * Concentration of reported registration volume across available TLD reports
 * for the same source reporting period.
 */
export function buildMarketConcentrationVisual(
  overview: RegistryMarketOverviewModel,
): MarketConcentrationVisual {
  if (overview.status !== "READY" || !overview.coverage) {
    return {
      status: "unavailable",
      reason: overview.userMessage || "Registry Market publication unavailable.",
      reportingPeriod: overview.sourceReportingPeriod,
      reportingPeriodLabel: overview.sourcePeriodLabel,
      availableReportCount: 0,
      missingReportCount: 0,
      tldCountInPublication: 0,
      totalRepresentedReportedDomains: 0,
      topFiveShare: null,
      topTenShare: null,
      ranked: [],
      measure: "Reported domain-base concentration",
      denominatorLabel: "sum of available TLD reported domain bases",
      source: overview.sourceSystemLabel,
    };
  }

  const available = overview.domainBaseRanking.filter((r) => r.totalDomains > 0);
  const total = available.reduce((n, r) => n + r.totalDomains, 0);
  if (total <= 0 || available.length === 0) {
    return {
      status: "unavailable",
      reason: "No available reported domain bases for this period.",
      reportingPeriod: overview.sourceReportingPeriod,
      reportingPeriodLabel: overview.sourcePeriodLabel,
      availableReportCount: overview.coverage.availableAtSourcePeriod,
      missingReportCount: overview.coverage.missingAtSourcePeriod,
      tldCountInPublication: overview.coverage.tldCountInPublication,
      totalRepresentedReportedDomains: 0,
      topFiveShare: null,
      topTenShare: null,
      ranked: [],
      measure: "Reported domain-base concentration",
      denominatorLabel: "sum of available TLD reported domain bases",
      source: `${overview.sourceSystemLabel} · ${overview.sourcePeriodLabel}`,
    };
  }

  let cumulative = 0;
  const ranked = available.map((r) => {
    const share = r.totalDomains / total;
    cumulative += share;
    return {
      rank: r.rank,
      tldAsciiLabel: r.tldAsciiLabel,
      displayLabel: r.displayLabel,
      href: r.href,
      totalDomains: r.totalDomains,
      shareOfRepresented: roundShare(share),
      cumulativeShare: roundShare(cumulative),
    };
  });

  const topFive = ranked.slice(0, 5).reduce((n, r) => n + r.totalDomains, 0);
  const topTen = ranked.slice(0, 10).reduce((n, r) => n + r.totalDomains, 0);

  return {
    status: "available",
    reason: null,
    reportingPeriod: overview.sourceReportingPeriod,
    reportingPeriodLabel: overview.sourcePeriodLabel,
    availableReportCount: overview.coverage.availableAtSourcePeriod,
    missingReportCount: overview.coverage.missingAtSourcePeriod,
    tldCountInPublication: overview.coverage.tldCountInPublication,
    totalRepresentedReportedDomains: total,
    topFiveShare: roundShare(topFive / total),
    topTenShare: roundShare(topTen / total),
    ranked,
    measure: "Concentration of reported registration volume across represented TLDs",
    denominatorLabel: `${available.length} available TLD reports · ${total.toLocaleString("en-US")} reported domains (missing reports excluded, not zeroed)`,
    source: `${overview.sourceSystemLabel} · period ${overview.sourcePeriodLabel} · sha ${overview.publicationShaShort ?? "—"}`,
  };
}

/**
 * Month-over-month movement among TLDs with comparable MoM metrics.
 * Absolute change is derived from current base and MoM ratio when available.
 */
export function buildMarketMovementVisual(
  overview: RegistryMarketOverviewModel,
  limit = 12,
): MarketMovementVisual {
  if (overview.status !== "READY") {
    return {
      status: "unavailable",
      reason: overview.userMessage || "Registry Market publication unavailable.",
      reportingPeriodLabel: overview.sourcePeriodLabel,
      rows: [],
      measure: "Month-over-month reported domain change",
      denominatorLabel: "TLDs with available MoM growth vs prior comparable period",
      source: overview.sourceSystemLabel,
    };
  }

  const rows = overview.monthOverMonthGrowthRanking.slice(0, limit).map((r) => {
    const ratio = r.monthOverMonthGrowth;
    // domains_prev ≈ domains_now / (1 + ratio); absolute ≈ domains_now - domains_prev
    const approximateAbsoluteChange =
      Number.isFinite(ratio) && ratio !== -1
        ? Math.round(r.totalDomains - r.totalDomains / (1 + ratio))
        : null;
    return {
      rank: r.rank,
      tldAsciiLabel: r.tldAsciiLabel,
      displayLabel: r.displayLabel,
      href: r.href,
      totalDomains: r.totalDomains,
      monthOverMonthGrowth: ratio,
      approximateAbsoluteChange,
    };
  });

  if (rows.length === 0) {
    return {
      status: "unavailable",
      reason: "No comparable month-over-month growth values for this period.",
      reportingPeriodLabel: overview.sourcePeriodLabel,
      rows: [],
      measure: "Month-over-month reported domain change",
      denominatorLabel: "TLDs with available MoM growth vs prior comparable period",
      source: overview.sourceSystemLabel,
    };
  }

  return {
    status: "available",
    reason: null,
    reportingPeriodLabel: overview.sourcePeriodLabel,
    rows,
    measure: "Month-over-month reported domain change (percentage and approximate absolute)",
    denominatorLabel: "TLDs with available MoM growth vs prior comparable period — not interpolated",
    source: `${overview.sourceSystemLabel} · ${overview.sourcePeriodLabel}`,
  };
}

export function buildMarketHistoryVisual(
  detail: RegistryMarketDetailModel,
): MarketHistoryVisual {
  if (detail.status !== "READY" && detail.status !== "MISSING_CURRENT_REPORT") {
    return {
      status: "unavailable",
      reason: detail.userMessage || "TLD detail unavailable.",
      points: [],
      maxDomains: 0,
      measure: "Historical reported domain base",
      source: detail.sourceSystemLabel,
    };
  }

  const points = detail.historyRows
    .filter((r) => r.availability === "AVAILABLE" && r.totalDomains != null)
    .map((r) => ({
      reportingPeriod: r.reportingPeriod,
      periodLabel: r.periodLabel,
      totalDomains: r.totalDomains!,
    }))
    .sort((a, b) => a.reportingPeriod.localeCompare(b.reportingPeriod));

  if (points.length < 2) {
    return {
      status: "insufficient",
      reason:
        detail.historyNote
        ?? "Fewer than two dated available observations — trend line withheld.",
      points,
      maxDomains: points[0]?.totalDomains ?? 0,
      measure: "Historical reported domain base",
      source: `${detail.sourceSystemLabel} · ${detail.displayLabel ?? detail.tldAsciiLabel}`,
    };
  }

  return {
    status: "available",
    reason: null,
    points,
    maxDomains: Math.max(...points.map((p) => p.totalDomains)),
    measure: "Historical reported domain base",
    source: `${detail.sourceSystemLabel} · ${detail.displayLabel ?? detail.tldAsciiLabel}`,
  };
}
