/**
 * RIH-FCAST-DATA-02 — Bounded 2012-round Historic Y≈4 MRR cohort.
 *
 * Historic forecasts for 2026 proposed strings are **cohort benchmarks**, not
 * claims that a proposed string already has registry history.
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  absoluteIcannUrl,
  parseRegistryReportsIndex,
  parseTldReportPage,
} from "@/market-baseline-mrr/discover";
import { normalizeTransactions } from "@/market-baseline-mrr/normalize";
import { assertReportingPeriod } from "@/market-baseline-mrr/period";
import { MRR_INDEX_URL, type ReportingPeriod } from "@/market-baseline-mrr/types";

export const FORECAST_HISTORIC_COHORT_SCHEMA_VERSION = 1 as const;
export const FORECAST_HISTORIC_COHORT_KIND = "forecast-historic-y4-cohort-v1" as const;

export const FORECAST_HISTORIC_COHORT_RELATIVE_PATH =
  "src/lib/fixtures/forecast-real-data-02/historic-y4-cohort-v1.json";

/**
 * Bounded open/generic 2012-round comparison TLD labels.
 * Resource page URLs are resolved from the live ICANN registry-reports index
 * at acquisition time (dates in ICANN slugs vary).
 */
export const FORECAST_HISTORIC_COHORT_LABELS = [
  "xyz",
  "club",
  "online",
  "site",
  "store",
  "tech",
  "space",
  "website",
  "fun",
  "top",
  "win",
  "wang",
  "link",
  "click",
  "loan",
  "party",
  "science",
  "date",
  "download",
  "review",
  "global",
  "email",
  "cloud",
  "blog",
  "shop",
  "app",
  "art",
  "design",
  "news",
  "live",
  "vip",
  "work",
  "world",
  "today",
  "digital",
  "company",
  "network",
  "group",
  "ltd",
  "icu",
] as const;

export type ForecastHistoricCohortSeed = {
  tldAsciiLabel: string;
  resourcePageUrl: string;
};

const UA = "RIH-Forecast-DATA-02/1.0 (+https://forgeforward.app; registry-intelligence-hub)";
const YEAR_FOUR_MONTHS = 48;
const PERIOD_TOLERANCE_MONTHS = 3;

export type HistoricCohortMember = {
  tldAsciiLabel: string;
  resourcePageUrl: string;
  firstReportingPeriod: ReportingPeriod;
  targetYearFourPeriod: ReportingPeriod;
  selectedReportingPeriod: ReportingPeriod;
  periodOffsetMonths: number;
  totalDomains: number;
  sourceUrl: string;
  rawSha256: string;
  method: "first_mrr_period_plus_48_months";
};

export type HistoricCohortDocument = {
  schemaVersion: typeof FORECAST_HISTORIC_COHORT_SCHEMA_VERSION;
  kind: typeof FORECAST_HISTORIC_COHORT_KIND;
  generatedAt: string;
  mrrIndexUrl: string;
  selectionCriteria: string[];
  exclusions: string[];
  uncertaintyNotes: string[];
  yearFourMonths: number;
  periodToleranceMonths: number;
  requestedSeedCount: number;
  included: HistoricCohortMember[];
  skipped: Array<{ tldAsciiLabel: string; reason: string; resourcePageUrl: string }>;
  summary: {
    includedCount: number;
    skippedCount: number;
    low: number | null;
    middle: number | null;
    high: number | null;
    min: number | null;
    max: number | null;
  };
};

export type HistoricBenchmarkBand = {
  low: number;
  middle: number;
  high: number;
  cohortSize: number;
  method: string;
};

function sha256Hex(buf: Buffer | string): string {
  return createHash("sha256").update(buf).digest("hex");
}

function periodToIndex(period: ReportingPeriod): number {
  const y = Number(period.slice(0, 4));
  const m = Number(period.slice(5, 7));
  return y * 12 + (m - 1);
}

function indexToPeriod(index: number): ReportingPeriod {
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return assertReportingPeriod(`${y}-${String(m).padStart(2, "0")}`);
}

export function addMonthsToPeriod(period: ReportingPeriod, months: number): ReportingPeriod {
  return indexToPeriod(periodToIndex(assertReportingPeriod(period)) + months);
}

export function percentileNearestRank(sortedAsc: number[], p: number): number {
  if (!sortedAsc.length) throw new Error("percentile requires a non-empty sample");
  if (p <= 0) return sortedAsc[0]!;
  if (p >= 1) return sortedAsc[sortedAsc.length - 1]!;
  const rank = Math.ceil(p * sortedAsc.length) - 1;
  return sortedAsc[Math.max(0, Math.min(sortedAsc.length - 1, rank))]!;
}

export function selectNearestPeriod(
  available: readonly ReportingPeriod[],
  target: ReportingPeriod,
  toleranceMonths: number,
): { period: ReportingPeriod; offsetMonths: number } | null {
  if (!available.length) return null;
  const targetIdx = periodToIndex(target);
  let best: { period: ReportingPeriod; offsetMonths: number } | null = null;
  for (const period of available) {
    const offset = periodToIndex(period) - targetIdx;
    if (Math.abs(offset) > toleranceMonths) continue;
    if (!best || Math.abs(offset) < Math.abs(best.offsetMonths)) {
      best = { period, offsetMonths: offset };
    }
  }
  return best;
}

export function summarizeCohortDomains(totalDomains: number[]): HistoricCohortDocument["summary"] {
  if (!totalDomains.length) {
    return {
      includedCount: 0,
      skippedCount: 0,
      low: null,
      middle: null,
      high: null,
      min: null,
      max: null,
    };
  }
  const sorted = [...totalDomains].sort((a, b) => a - b);
  return {
    includedCount: sorted.length,
    skippedCount: 0,
    low: percentileNearestRank(sorted, 0.25),
    middle: percentileNearestRank(sorted, 0.5),
    high: percentileNearestRank(sorted, 0.75),
    min: sorted[0]!,
    max: sorted[sorted.length - 1]!,
  };
}

export function historicBenchmarkFromCohort(
  doc: HistoricCohortDocument,
): HistoricBenchmarkBand | null {
  if (
    doc.summary.low == null ||
    doc.summary.middle == null ||
    doc.summary.high == null ||
    doc.included.length < 8
  ) {
    return null;
  }
  return {
    low: doc.summary.low,
    middle: doc.summary.middle,
    high: doc.summary.high,
    cohortSize: doc.included.length,
    method: `p25/p50/p75 of ${doc.included.length} open/generic 2012-round TLDs at first-MRR-period + ${doc.yearFourMonths} months (±${doc.periodToleranceMonths})`,
  };
}

async function fetchText(url: string): Promise<{ ok: true; text: string; finalUrl: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html,text/csv,*/*" },
      redirect: "follow",
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status} for ${url}` };
    return { ok: true, text: await res.text(), finalUrl: res.url };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function resolveHistoricCohortSeed(options?: {
  fetchImpl?: typeof fetchText;
  labels?: readonly string[];
}): Promise<{ seed: ForecastHistoricCohortSeed[]; skipped: HistoricCohortDocument["skipped"] }> {
  const fetchImpl = options?.fetchImpl ?? fetchText;
  const labels = options?.labels ?? FORECAST_HISTORIC_COHORT_LABELS;
  const index = await fetchImpl(MRR_INDEX_URL);
  if (!index.ok) {
    return {
      seed: [],
      skipped: labels.map((tldAsciiLabel) => ({
        tldAsciiLabel,
        resourcePageUrl: MRR_INDEX_URL,
        reason: `Registry-reports index fetch failed: ${index.error}`,
      })),
    };
  }
  const byLabel = new Map(
    parseRegistryReportsIndex(index.text).map((row) => [row.tldAsciiLabel, row.resourcePageUrl] as const),
  );
  const seed: ForecastHistoricCohortSeed[] = [];
  const skipped: HistoricCohortDocument["skipped"] = [];
  for (const tldAsciiLabel of labels) {
    const resourcePageUrl = byLabel.get(tldAsciiLabel);
    if (!resourcePageUrl) {
      skipped.push({
        tldAsciiLabel,
        resourcePageUrl: MRR_INDEX_URL,
        reason: "Label not present on ICANN registry-reports index",
      });
      continue;
    }
    seed.push({ tldAsciiLabel, resourcePageUrl });
  }
  return { seed, skipped };
}

export async function acquireHistoricYearFourCohort(options?: {
  cwd?: string;
  seed?: ForecastHistoricCohortSeed[];
  fetchImpl?: typeof fetchText;
  write?: boolean;
}): Promise<HistoricCohortDocument> {
  const cwd = options?.cwd ?? process.cwd();
  const fetchImpl = options?.fetchImpl ?? fetchText;
  const resolved =
    options?.seed != null
      ? { seed: options.seed, skipped: [] as HistoricCohortDocument["skipped"] }
      : await resolveHistoricCohortSeed({ fetchImpl });
  const seed = resolved.seed;
  const included: HistoricCohortMember[] = [];
  const skipped: HistoricCohortDocument["skipped"] = [...resolved.skipped];

  for (const entry of seed) {
    const page = await fetchImpl(entry.resourcePageUrl);
    if (!page.ok) {
      skipped.push({
        tldAsciiLabel: entry.tldAsciiLabel,
        resourcePageUrl: entry.resourcePageUrl,
        reason: page.error,
      });
      continue;
    }
    const discovered = parseTldReportPage(page.text, entry.tldAsciiLabel, entry.resourcePageUrl);
    const periods = [...discovered.transactionsPeriods].sort();
    if (!periods.length) {
      skipped.push({
        tldAsciiLabel: entry.tldAsciiLabel,
        resourcePageUrl: entry.resourcePageUrl,
        reason: "No transactions CSV periods discovered on ICANN registry-reports page",
      });
      continue;
    }
    const firstReportingPeriod = periods[0]!;
    const targetYearFourPeriod = addMonthsToPeriod(firstReportingPeriod, YEAR_FOUR_MONTHS);
    const nearest = selectNearestPeriod(periods, targetYearFourPeriod, PERIOD_TOLERANCE_MONTHS);
    if (!nearest) {
      skipped.push({
        tldAsciiLabel: entry.tldAsciiLabel,
        resourcePageUrl: entry.resourcePageUrl,
        reason: `No MRR period within ±${PERIOD_TOLERANCE_MONTHS} months of target ${targetYearFourPeriod} (first=${firstReportingPeriod})`,
      });
      continue;
    }
    const sourceUrl = discovered.transactionsByPeriod[nearest.period];
    if (!sourceUrl) {
      skipped.push({
        tldAsciiLabel: entry.tldAsciiLabel,
        resourcePageUrl: entry.resourcePageUrl,
        reason: `Missing transactions URL for selected period ${nearest.period}`,
      });
      continue;
    }
    const csv = await fetchImpl(absoluteIcannUrl(sourceUrl));
    if (!csv.ok) {
      skipped.push({
        tldAsciiLabel: entry.tldAsciiLabel,
        resourcePageUrl: entry.resourcePageUrl,
        reason: `CSV download failed for ${nearest.period}: ${csv.error}`,
      });
      continue;
    }
    const rawBytes = Buffer.from(csv.text, "utf8");
    const normalized = normalizeTransactions({
      rawText: csv.text,
      rawBytes,
      tldAsciiLabel: entry.tldAsciiLabel,
      reportingPeriod: nearest.period,
      sourceUrl: absoluteIcannUrl(sourceUrl),
      resourcePageUrl: entry.resourcePageUrl,
    });
    if (normalized.outcome !== "SUCCESS") {
      skipped.push({
        tldAsciiLabel: entry.tldAsciiLabel,
        resourcePageUrl: entry.resourcePageUrl,
        reason: `Normalize ${normalized.outcome}: ${normalized.error}`,
      });
      continue;
    }
    included.push({
      tldAsciiLabel: entry.tldAsciiLabel,
      resourcePageUrl: entry.resourcePageUrl,
      firstReportingPeriod,
      targetYearFourPeriod,
      selectedReportingPeriod: nearest.period,
      periodOffsetMonths: nearest.offsetMonths,
      totalDomains: normalized.snapshot.metrics.totalDomains,
      sourceUrl: absoluteIcannUrl(sourceUrl),
      rawSha256: sha256Hex(rawBytes),
      method: "first_mrr_period_plus_48_months",
    });
  }

  included.sort((a, b) => a.tldAsciiLabel.localeCompare(b.tldAsciiLabel));
  const summary = summarizeCohortDomains(included.map((m) => m.totalDomains));
  summary.skippedCount = skipped.length;

  const doc: HistoricCohortDocument = {
    schemaVersion: FORECAST_HISTORIC_COHORT_SCHEMA_VERSION,
    kind: FORECAST_HISTORIC_COHORT_KIND,
    generatedAt: new Date().toISOString(),
    mrrIndexUrl: MRR_INDEX_URL,
    selectionCriteria: [
      "Open/generic 2012-round gTLDs with durable ICANN Monthly Registry Report pages",
      `Year-four observation = first discovered transactions period + ${YEAR_FOUR_MONTHS} months`,
      `Accept nearest available period within ±${PERIOD_TOLERANCE_MONTHS} months of the target`,
      "Bounded seed list only — not a full-market MRR archive acquisition",
    ],
    exclusions: [
      "Closed-brand / single-registrant marks are not seeded",
      "Primarily geographic labels are avoided in the seed list",
      "Members without a usable Y≈4 transactions CSV are skipped (not zero-filled)",
    ],
    uncertaintyNotes: [
      "First MRR period is a reproducible proxy for operational start; it is not identical to IANA delegation day",
      "Open gTLD outcomes vary widely; p25/p50/p75 express cohort dispersion, not confidence intervals for a specific 2026 string",
      "Historic values are benchmarks for 2026 proposals — they do not assert that a proposed string already has registrations",
    ],
    yearFourMonths: YEAR_FOUR_MONTHS,
    periodToleranceMonths: PERIOD_TOLERANCE_MONTHS,
    requestedSeedCount: seed.length,
    included,
    skipped,
    summary,
  };

  if (options?.write !== false) {
    const outPath = path.resolve(cwd, FORECAST_HISTORIC_COHORT_RELATIVE_PATH);
    await mkdir(path.dirname(outPath), { recursive: true });
    await writeFile(outPath, `${JSON.stringify(doc, null, 2)}\n`, "utf8");
  }
  return doc;
}

export async function loadHistoricYearFourCohort(
  cwd = process.cwd(),
): Promise<HistoricCohortDocument | null> {
  try {
    const raw = await readFile(path.resolve(cwd, FORECAST_HISTORIC_COHORT_RELATIVE_PATH), "utf8");
    const doc = JSON.parse(raw) as HistoricCohortDocument;
    if (doc.kind !== FORECAST_HISTORIC_COHORT_KIND) return null;
    return doc;
  } catch {
    return null;
  }
}

/** Empirical Modern conversion ratios from cohort labels' ActiveDNS demand → Y+4 MRR. */
export function calibrateModernFactorsFromCohort(options: {
  cohort: HistoricCohortDocument;
  measuredByLabel: ReadonlyMap<string, number>;
  minDemand?: number;
}): {
  factors: { conservative: number; expected: number; optimistic: number } | null;
  sampleSize: number;
  ratios: number[];
  note: string;
} {
  const minDemand = options.minDemand ?? 50;
  const ratios: number[] = [];
  for (const member of options.cohort.included) {
    const demand = options.measuredByLabel.get(member.tldAsciiLabel);
    if (demand == null || demand < minDemand) continue;
    ratios.push(member.totalDomains / demand);
  }
  ratios.sort((a, b) => a - b);
  if (ratios.length < 5) {
    return {
      factors: null,
      sampleSize: ratios.length,
      ratios,
      note: `Insufficient cohort overlap with ActiveDNS demand (n=${ratios.length}, minDemand=${minDemand}) to recalibrate conversion factors for the expanded panel. Old 0.8/1.9/3.2 factors are not applied to .com-inclusive counts.`,
    };
  }
  return {
    factors: {
      conservative: percentileNearestRank(ratios, 0.25),
      expected: percentileNearestRank(ratios, 0.5),
      optimistic: percentileNearestRank(ratios, 0.75),
    },
    sampleSize: ratios.length,
    ratios,
    note: `Modern Low/Middle/High factors recalibrated as p25/p50/p75 of (Y≈4 MRR totalDomains ÷ ActiveDNS panel suffix demand) over ${ratios.length} cohort labels with demand ≥ ${minDemand}. Legacy 0.8/1.9/3.2 factors are not used on the .com-inclusive panel.`,
  };
}
