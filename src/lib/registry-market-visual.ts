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

/** Parse YYYY-MM reporting periods into ordered month indices. */
export function reportingPeriodToMonthIndex(period: string): number | null {
  const m = /^(\d{4})-(\d{2})$/.exec(period.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (!Number.isFinite(year) || month < 1 || month > 12) return null;
  return year * 12 + (month - 1);
}

export function monthIndexToReportingPeriod(index: number): string {
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Reconstruct prior-period base and absolute change from MoM ratio and current base.
 * previous ≈ current / (1 + ratio); absolute ≈ current − previous.
 * Rejects non-finite ratios, ratio ≤ -1, and non-finite/negative current bases.
 */
export function approximateAbsoluteChangeFromMom(
  currentDomains: number,
  monthOverMonthGrowth: number,
): { previousBase: number; absoluteChange: number } | null {
  if (!Number.isFinite(currentDomains) || currentDomains < 0) return null;
  if (!Number.isFinite(monthOverMonthGrowth) || monthOverMonthGrowth <= -1) return null;
  if (currentDomains === 0) {
    // Zero current base: absolute change is 0 when ratio is defined (no volume).
    return { previousBase: 0, absoluteChange: 0 };
  }
  const previousBase = currentDomains / (1 + monthOverMonthGrowth);
  if (!Number.isFinite(previousBase) || previousBase < 0) return null;
  return {
    previousBase: Math.round(previousBase),
    absoluteChange: Math.round(currentDomains - previousBase),
  };
}

export type MarketConcentrationVisual = {
  status: "available" | "unavailable";
  reason: string | null;
  reportingPeriod: string | null;
  reportingPeriodLabel: string | null;
  availableReportCount: number;
  missingReportCount: number;
  tldCountInPublication: number;
  /** Sum of reported domain bases for available reports only (missing ≠ 0; valid zero included). */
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
    previousBase: number | null;
    /** Absolute change: preferred prior absolute when supplied; else reconstructed. */
    approximateAbsoluteChange: number | null;
    absoluteChangeMethod: "prior-absolute" | "reconstructed" | "unavailable";
  }>;
  measure: string;
  denominatorLabel: string;
  source: string;
};

export type MarketHistorySeriesPoint = {
  reportingPeriod: string;
  periodLabel: string;
  totalDomains: number | null;
  availability: "AVAILABLE" | "MISSING";
  monthIndex: number;
};

export type MarketHistoryVisual = {
  status: "available" | "insufficient" | "unavailable";
  reason: string | null;
  /** Calendar-complete series from first to last observation month (gaps explicit). */
  series: MarketHistorySeriesPoint[];
  /** Available observations only (exact values). */
  availablePoints: Array<{
    reportingPeriod: string;
    periodLabel: string;
    totalDomains: number;
    monthIndex: number;
  }>;
  /** Connected polyline segments (broken across missing months). */
  lineSegments: Array<Array<{ monthIndex: number; totalDomains: number }>>;
  yMin: number;
  yMax: number;
  yBaselineNote: string | null;
  monthIndexMin: number;
  monthIndexMax: number;
  measure: string;
  source: string;
};

/**
 * Concentration of reported registration volume across available TLD reports
 * for the same source reporting period (complete available population, including valid zeros).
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

  // domainBaseRanking is the available reporting population; include valid zeros.
  const available = overview.domainBaseRanking.filter(
    (r) => Number.isFinite(r.totalDomains) && r.totalDomains >= 0,
  );
  const total = available.reduce((n, r) => n + r.totalDomains, 0);
  if (available.length === 0) {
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
    const share = total > 0 ? r.totalDomains / total : 0;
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
    topFiveShare: total > 0 ? roundShare(topFive / total) : 0,
    topTenShare: total > 0 ? roundShare(topTen / total) : 0,
    ranked,
    measure: "Concentration of reported registration volume across represented TLDs",
    denominatorLabel: `${available.length} available TLD reports · ${total.toLocaleString("en-US")} reported domains (complete available population; missing reports excluded, not zeroed)`,
    source: `${overview.sourceSystemLabel} · period ${overview.sourcePeriodLabel} · sha ${overview.publicationShaShort ?? "—"}`,
  };
}

/**
 * Month-over-month movement among TLDs with comparable MoM metrics.
 * Absolute change prefers an explicit prior absolute when provided via opts map;
 * otherwise reconstructs previous ≈ current / (1 + MoM).
 */
export function buildMarketMovementVisual(
  overview: RegistryMarketOverviewModel,
  limit = 12,
  priorAbsoluteByTld?: ReadonlyMap<string, number>,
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

  const rows = overview.monthOverMonthGrowthRanking
    .slice(0, limit)
    .map((r) => {
      const ratio = r.monthOverMonthGrowth;
      const prior = priorAbsoluteByTld?.get(r.tldAsciiLabel);
      if (prior != null && Number.isFinite(prior) && prior >= 0 && Number.isFinite(r.totalDomains)) {
        return {
          rank: r.rank,
          tldAsciiLabel: r.tldAsciiLabel,
          displayLabel: r.displayLabel,
          href: r.href,
          totalDomains: r.totalDomains,
          monthOverMonthGrowth: ratio,
          previousBase: prior,
          approximateAbsoluteChange: Math.round(r.totalDomains - prior),
          absoluteChangeMethod: "prior-absolute" as const,
        };
      }
      const reconstructed = approximateAbsoluteChangeFromMom(r.totalDomains, ratio);
      return {
        rank: r.rank,
        tldAsciiLabel: r.tldAsciiLabel,
        displayLabel: r.displayLabel,
        href: r.href,
        totalDomains: r.totalDomains,
        monthOverMonthGrowth: ratio,
        previousBase: reconstructed?.previousBase ?? null,
        approximateAbsoluteChange: reconstructed?.absoluteChange ?? null,
        absoluteChangeMethod: reconstructed
          ? ("reconstructed" as const)
          : ("unavailable" as const),
      };
    })
    .filter((r) => Number.isFinite(r.monthOverMonthGrowth) && r.monthOverMonthGrowth > -1);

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
    measure: "Month-over-month reported domain change (percentage and absolute)",
    denominatorLabel:
      "TLDs with available MoM growth vs prior comparable period — not interpolated; absolute Δ uses prior absolute when known, else previous ≈ current / (1 + MoM)",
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
      series: [],
      availablePoints: [],
      lineSegments: [],
      yMin: 0,
      yMax: 0,
      yBaselineNote: null,
      monthIndexMin: 0,
      monthIndexMax: 0,
      measure: "Historical reported domain base",
      source: detail.sourceSystemLabel,
    };
  }

  const sortedRows = [...detail.historyRows].sort((a, b) =>
    a.reportingPeriod.localeCompare(b.reportingPeriod),
  );

  const indexed = sortedRows
    .map((r) => {
      const monthIndex = reportingPeriodToMonthIndex(r.reportingPeriod);
      if (monthIndex == null) return null;
      return { row: r, monthIndex };
    })
    .filter((x): x is NonNullable<typeof x> => x != null);

  const availablePoints = indexed
    .filter(
      (x) =>
        x.row.availability === "AVAILABLE"
        && x.row.totalDomains != null
        && Number.isFinite(x.row.totalDomains),
    )
    .map((x) => ({
      reportingPeriod: x.row.reportingPeriod,
      periodLabel: x.row.periodLabel,
      totalDomains: x.row.totalDomains as number,
      monthIndex: x.monthIndex,
    }));

  if (availablePoints.length < 2 && indexed.length < 2) {
    return {
      status: "insufficient",
      reason:
        detail.historyNote
        ?? "Fewer than two dated available observations — trend line withheld.",
      series: indexed.map((x) => ({
        reportingPeriod: x.row.reportingPeriod,
        periodLabel: x.row.periodLabel,
        totalDomains: x.row.totalDomains,
        availability: x.row.availability,
        monthIndex: x.monthIndex,
      })),
      availablePoints,
      lineSegments: [],
      yMin: 0,
      yMax: availablePoints[0]?.totalDomains ?? 0,
      yBaselineNote: null,
      monthIndexMin: indexed[0]?.monthIndex ?? 0,
      monthIndexMax: indexed[indexed.length - 1]?.monthIndex ?? 0,
      measure: "Historical reported domain base",
      source: `${detail.sourceSystemLabel} · ${detail.displayLabel ?? detail.tldAsciiLabel}`,
    };
  }

  if (availablePoints.length < 2) {
    return {
      status: "insufficient",
      reason:
        detail.historyNote
        ?? "Fewer than two dated available observations — trend line withheld.",
      series: indexed.map((x) => ({
        reportingPeriod: x.row.reportingPeriod,
        periodLabel: x.row.periodLabel,
        totalDomains: x.row.totalDomains,
        availability: x.row.availability,
        monthIndex: x.monthIndex,
      })),
      availablePoints,
      lineSegments: [],
      yMin: 0,
      yMax: availablePoints[0]?.totalDomains ?? 0,
      yBaselineNote: null,
      monthIndexMin: indexed[0]?.monthIndex ?? 0,
      monthIndexMax: indexed[indexed.length - 1]?.monthIndex ?? 0,
      measure: "Historical reported domain base",
      source: `${detail.sourceSystemLabel} · ${detail.displayLabel ?? detail.tldAsciiLabel}`,
    };
  }

  const monthIndexMin = Math.min(...indexed.map((x) => x.monthIndex));
  const monthIndexMax = Math.max(...indexed.map((x) => x.monthIndex));
  const byMonth = new Map(indexed.map((x) => [x.monthIndex, x.row]));

  const series: MarketHistorySeriesPoint[] = [];
  for (let mi = monthIndexMin; mi <= monthIndexMax; mi += 1) {
    const row = byMonth.get(mi);
    if (row) {
      series.push({
        reportingPeriod: row.reportingPeriod,
        periodLabel: row.periodLabel,
        totalDomains:
          row.availability === "AVAILABLE" && row.totalDomains != null
            ? row.totalDomains
            : null,
        availability: row.availability,
        monthIndex: mi,
      });
    } else {
      // Calendar gap with no row in source history — treat as missing period.
      const period = monthIndexToReportingPeriod(mi);
      series.push({
        reportingPeriod: period,
        periodLabel: period,
        totalDomains: null,
        availability: "MISSING",
        monthIndex: mi,
      });
    }
  }

  const lineSegments: Array<Array<{ monthIndex: number; totalDomains: number }>> = [];
  let current: Array<{ monthIndex: number; totalDomains: number }> = [];
  for (const p of series) {
    if (p.availability === "AVAILABLE" && p.totalDomains != null) {
      current.push({ monthIndex: p.monthIndex, totalDomains: p.totalDomains });
    } else if (current.length) {
      if (current.length >= 2) lineSegments.push(current);
      else if (current.length === 1) {
        // Lone point after a gap — keep as a degenerate segment for marker only.
        lineSegments.push(current);
      }
      current = [];
    }
  }
  if (current.length) lineSegments.push(current);

  const values = availablePoints.map((p) => p.totalDomains);
  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  // Honest useful scale: allow non-zero baseline when variation is small relative to level.
  const span = dataMax - dataMin;
  let yMin = 0;
  let yBaselineNote: string | null = null;
  if (span > 0 && dataMin > 0 && span / dataMax < 0.35) {
    yMin = Math.max(0, Math.floor(dataMin - span * 0.15));
    yBaselineNote = `Vertical scale starts at ${yMin.toLocaleString("en-US")} (not zero) to show period-to-period movement.`;
  }
  const yMax = dataMax === yMin ? dataMax + 1 : dataMax;

  return {
    status: "available",
    reason: null,
    series,
    availablePoints,
    lineSegments,
    yMin,
    yMax,
    yBaselineNote,
    monthIndexMin,
    monthIndexMax,
    measure: "Historical reported domain base",
    source: `${detail.sourceSystemLabel} · ${detail.displayLabel ?? detail.tldAsciiLabel}`,
  };
}
