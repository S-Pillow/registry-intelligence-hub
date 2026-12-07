/**
 * RIH-FCAST-METHOD-02A — Practical Adjusted Demand Forecast V2.
 *
 * Adjusted Demand = Raw Measured Suffix Demand × Assumed Purity
 * Estimated ~4-year DUM (ordinary shelf/registrar distribution):
 *   Low/Middle/High = round(Raw × Purity_band × ShelfMultiplier_band)
 *
 * Does not modify the accepted real-data-v1 Modern/Historic/Blend artifact.
 */

import {
  FORECAST_PURITY_PROFILES_V1,
  selectAssumedPurityProfile,
  type ForecastPurityProfileId,
  type ForecastPurityProfilesDocument,
  type ForecastPurityRates,
} from "@/lib/forecast-adjusted-demand-purity";
import type { ForecastPublicationScenarioBand } from "@/lib/forecast-publication-candidate";
import type {
  ForecastRealDataCatalogView,
  ForecastRealDataStringView,
} from "@/lib/forecast-real-data";

export const FORECAST_ADJUSTED_V2_KIND = "experimental-adjusted-forecast-v2" as const;
export const FORECAST_ADJUSTED_V2_SCHEMA_VERSION = 1 as const;
export const FORECAST_ADJUSTED_V2_TITLE = "Experimental Adjusted Forecast" as const;

/**
 * Toyroom published shelf-class observational reference band
 * (https://toyroom.ai/research/next-round): median 0.20×, IQR 0.15–0.29.
 * External reference values — not RIH-validated calibration factors.
 */
export const FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS = {
  low: 0.15,
  middle: 0.2,
  high: 0.29,
} as const;

export const FORECAST_ADJUSTED_V2_SHELF_SOURCE = {
  label: "Toyroom next-round shelf-class reference",
  url: "https://toyroom.ai/research/next-round",
  note: "External observational reference for ordinary registrar-shelf distribution. Not an RIH-validated statistical prediction interval. No separate renewal factor is applied — the reference already reflects mature registry sizes.",
} as const;

export type ForecastAdjustedV2RowStatus =
  | "estimated"
  | "demand_unavailable"
  | "excluded_brand"
  | "conversion_not_recommended";

export type ForecastAdjustedV2ScenarioBand = ForecastPublicationScenarioBand;

export type ForecastAdjustedV2Row = {
  stringLabel: string;
  extension: string;
  measuredDomainCount: number | null;
  status: ForecastAdjustedV2RowStatus;
  statusNote: string;
  confirmedClosedBrand: boolean;
  contested: boolean;
  compoundWordCandidate: boolean;
  purityProfileId: ForecastPurityProfileId;
  purityProfileLabel: string;
  purityRates: ForecastPurityRates;
  purityClassification: "planning_assumption";
  morphologicalRisk: boolean;
  morphologicalRiskReason: string | null;
  /** Raw × assumed purity (Low/Middle/High). Null when demand missing or brand-withheld. */
  adjustedDemand: ForecastAdjustedV2ScenarioBand | null;
  /** round(Raw × purity × shelf multiplier). Illustrative ~4-year DUM. */
  estimatedDum: ForecastAdjustedV2ScenarioBand | null;
  /** Existing Historic cohort benchmark for context (not averaged into V2). */
  historicBenchmark: ForecastAdjustedV2ScenarioBand | null;
  /** Existing production Modern scenarios for side-by-side comparison only. */
  legacyModern: ForecastAdjustedV2ScenarioBand | null;
  calculationExplanation: string;
  applicantCount: number;
  applicantLegalNames: string[];
  applicantHrefs: string[];
  applicationIds: string[];
};

export type ForecastAdjustedV2CatalogView = {
  kind: typeof FORECAST_ADJUSTED_V2_KIND;
  schemaVersion: typeof FORECAST_ADJUSTED_V2_SCHEMA_VERSION;
  title: typeof FORECAST_ADJUSTED_V2_TITLE;
  heading: string;
  disclaimer: string;
  methodologySummary: string;
  limitations: string[];
  shelfMultipliers: typeof FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS;
  shelfSource: typeof FORECAST_ADJUSTED_V2_SHELF_SOURCE;
  purityDocumentKind: string;
  purityDisclaimer: string;
  snapshotDate: string;
  referencePanelTlds: string[];
  measuredDemandSourceId: string;
  applicationCoverageSelectedCurrent: number;
  summary: {
    estimatedStringCount: number;
    morphologicalRiskCount: number;
    brandExcludedCount: number;
    demandUnavailableCount: number;
    conversionNotRecommendedCount: number;
  };
  labelSet: string[];
  strings: ForecastAdjustedV2Row[];
};

function roundNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

export function computeAdjustedDemandBand(
  rawDemand: number,
  rates: ForecastPurityRates,
): ForecastAdjustedV2ScenarioBand {
  return {
    low: roundNonNegative(rawDemand * rates.low),
    middle: roundNonNegative(rawDemand * rates.middle),
    high: roundNonNegative(rawDemand * rates.high),
  };
}

export function computeEstimatedDumBand(
  rawDemand: number,
  rates: ForecastPurityRates,
  multipliers: typeof FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS = FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS,
): ForecastAdjustedV2ScenarioBand {
  return {
    low: roundNonNegative(rawDemand * rates.low * multipliers.low),
    middle: roundNonNegative(rawDemand * rates.middle * multipliers.middle),
    high: roundNonNegative(rawDemand * rates.high * multipliers.high),
  };
}

function explainCalculation(args: {
  stringLabel: string;
  rawDemand: number | null;
  status: ForecastAdjustedV2RowStatus;
  profileLabel: string;
  rates: ForecastPurityRates;
  morphologicalRisk: boolean;
  estimatedDum: ForecastAdjustedV2ScenarioBand | null;
}): string {
  if (args.status === "excluded_brand") {
    return `Confirmed closed-brand string: measured matches may be shown, but Adjusted V2 numeric registration forecasts are withheld.`;
  }
  if (args.status === "demand_unavailable") {
    return `No ActiveDNS measured count is available for .${args.stringLabel}. Missing demand is not replaced with zero or with the Historic benchmark.`;
  }
  if (args.status === "conversion_not_recommended") {
    return `Measured matches exist, but Adjusted V2 conversion is reserved for word-like / compound labels (length ≥ 3).`;
  }
  const rates = `${Math.round(args.rates.low * 100)}% / ${Math.round(args.rates.middle * 100)}% / ${Math.round(args.rates.high * 100)}%`;
  const shelf = `${FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS.low}× / ${FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS.middle}× / ${FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS.high}×`;
  const risk = args.morphologicalRisk
    ? " Morphological-risk planning profile applied."
    : " General/unreviewed planning profile applied (not verified pure).";
  const dum = args.estimatedDum
    ? ` Estimated ~4-year DUM Low/Middle/High = ${args.estimatedDum.low.toLocaleString("en-US")} / ${args.estimatedDum.middle.toLocaleString("en-US")} / ${args.estimatedDum.high.toLocaleString("en-US")}.`
    : "";
  return `Raw measured matches ${args.rawDemand?.toLocaleString("en-US") ?? "—"} × assumed purity (${args.profileLabel}: ${rates}) × Toyroom shelf multipliers (${shelf}).${risk}${dum} Assumed purity is a planning assumption, not a measured rate.`;
}

export function projectAdjustedDemandV2Row(
  source: ForecastRealDataStringView,
  options?: {
    purityDocument?: ForecastPurityProfilesDocument;
    compoundWordCandidate?: boolean;
  },
): ForecastAdjustedV2Row {
  const purityDocument = options?.purityDocument ?? FORECAST_PURITY_PROFILES_V1;
  const selected = selectAssumedPurityProfile(source.stringLabel, purityDocument);
  const compound =
    options?.compoundWordCandidate ??
    // Prefer length/charset heuristic already used by Modern when not injected.
    (source.stringLabel.length >= 3 &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(source.stringLabel));

  let status: ForecastAdjustedV2RowStatus;
  let statusNote: string;
  let adjustedDemand: ForecastAdjustedV2ScenarioBand | null = null;
  let estimatedDum: ForecastAdjustedV2ScenarioBand | null = null;

  if (source.confirmedClosedBrand) {
    status = "excluded_brand";
    statusNote =
      "Confirmed closed-brand use case — Adjusted V2 registration scenarios withheld.";
  } else if (source.measuredDomainCount == null) {
    status = "demand_unavailable";
    statusNote =
      "ActiveDNS measured demand unavailable — not zero-filled and not replaced by Historic.";
  } else if (!compound) {
    status = "conversion_not_recommended";
    statusNote =
      "Measured matches retained; Adjusted V2 conversion reserved for word-like labels.";
  } else {
    status = "estimated";
    statusNote = "Experimental Adjusted Forecast scenarios available.";
    adjustedDemand = computeAdjustedDemandBand(
      source.measuredDomainCount,
      selected.profile.rates,
    );
    estimatedDum = computeEstimatedDumBand(
      source.measuredDomainCount,
      selected.profile.rates,
    );
  }

  const historicBenchmark = source.models.historic.scenarios
    ? { ...source.models.historic.scenarios }
    : null;
  const legacyModern = source.models.modern.scenarios
    ? { ...source.models.modern.scenarios }
    : null;

  return {
    stringLabel: source.stringLabel,
    extension: source.extension,
    measuredDomainCount: source.measuredDomainCount,
    status,
    statusNote,
    confirmedClosedBrand: source.confirmedClosedBrand,
    contested: Boolean(source.contested),
    compoundWordCandidate: compound,
    purityProfileId: selected.profileId,
    purityProfileLabel: selected.profile.label,
    purityRates: { ...selected.profile.rates },
    purityClassification: "planning_assumption",
    morphologicalRisk: selected.morphologicalRisk,
    morphologicalRiskReason: selected.morphologicalRiskReason,
    adjustedDemand,
    estimatedDum,
    historicBenchmark,
    legacyModern,
    calculationExplanation: explainCalculation({
      stringLabel: source.stringLabel,
      rawDemand: source.measuredDomainCount,
      status,
      profileLabel: selected.profile.label,
      rates: selected.profile.rates,
      morphologicalRisk: selected.morphologicalRisk,
      estimatedDum,
    }),
    applicantCount: source.applicantCount,
    applicantLegalNames: [...source.applicantLegalNames],
    applicantHrefs: [...source.applicantHrefs],
    applicationIds: [...source.applicationIds],
  };
}

export function buildAdjustedDemandV2Catalog(
  catalog: ForecastRealDataCatalogView,
  options?: { purityDocument?: ForecastPurityProfilesDocument },
): ForecastAdjustedV2CatalogView {
  const purityDocument = options?.purityDocument ?? FORECAST_PURITY_PROFILES_V1;
  const strings = catalog.strings.map((row) =>
    projectAdjustedDemandV2Row(row, { purityDocument }),
  );

  let estimatedStringCount = 0;
  let morphologicalRiskCount = 0;
  let brandExcludedCount = 0;
  let demandUnavailableCount = 0;
  let conversionNotRecommendedCount = 0;
  for (const row of strings) {
    if (row.morphologicalRisk) morphologicalRiskCount += 1;
    if (row.status === "estimated") estimatedStringCount += 1;
    else if (row.status === "excluded_brand") brandExcludedCount += 1;
    else if (row.status === "demand_unavailable") demandUnavailableCount += 1;
    else conversionNotRecommendedCount += 1;
  }

  return {
    kind: FORECAST_ADJUSTED_V2_KIND,
    schemaVersion: FORECAST_ADJUSTED_V2_SCHEMA_VERSION,
    title: FORECAST_ADJUSTED_V2_TITLE,
    heading: "Experimental Adjusted Forecast — 2026",
    disclaimer:
      "Experimental Adjusted Forecast based on planning assumptions — not a validated prediction. Assumed purity is provisional sensitivity input, not measured evidence. Shelf multipliers are an external observational reference (Toyroom), not RIH-validated intervals.",
    methodologySummary:
      "Adjusted Demand = raw ActiveDNS suffix matches × assumed purity (General 50/75/100% or Morphological 2/10/25%). Estimated ~4-year domains under management for an ordinary shelf/registrar-distribution launch = round(raw × purity × Toyroom shelf multipliers 0.15 / 0.20 / 0.29). Historic cohort benchmark is shown for context only and is not averaged into Adjusted V2. Legacy Modern/Historic/Blend remain unchanged.",
    limitations: [
      "Assumed purity percentages are planning assumptions, not measured purity rates.",
      "The morphological-risk watchlist is small and non-exhaustive; unflagged strings are not verified pure.",
      FORECAST_ADJUSTED_V2_SHELF_SOURCE.note,
      "Closed-brand strings withhold numeric registration forecasts.",
      "Missing measured demand stays unavailable — never replaced by zero or Historic.",
      "Adjusted V2 is gated preview only and is not the production Forecast publication.",
      ...catalog.limitations.slice(0, 3),
    ],
    shelfMultipliers: { ...FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS },
    shelfSource: { ...FORECAST_ADJUSTED_V2_SHELF_SOURCE },
    purityDocumentKind: purityDocument.kind,
    purityDisclaimer: purityDocument.disclaimer,
    snapshotDate: catalog.snapshotDate,
    referencePanelTlds: [...catalog.referencePanelTlds],
    measuredDemandSourceId: catalog.measuredDemandSourceId,
    applicationCoverageSelectedCurrent:
      catalog.applicationCoverage.selectedCurrentStringCount,
    summary: {
      estimatedStringCount,
      morphologicalRiskCount,
      brandExcludedCount,
      demandUnavailableCount,
      conversionNotRecommendedCount,
    },
    labelSet: strings.map((row) => row.stringLabel),
    strings,
  };
}

export type ForecastAdjustedV2ComparisonRow = {
  extension: string;
  stringLabel: string;
  measuredDomainCount: number | null;
  purityProfileId: ForecastPurityProfileId;
  purityProfileLabel: string;
  assumedPurityMiddle: number;
  morphologicalRisk: boolean;
  status: ForecastAdjustedV2RowStatus;
  legacyModern: ForecastAdjustedV2ScenarioBand | null;
  adjustedDum: ForecastAdjustedV2ScenarioBand | null;
  middlePercentChange: number | null;
  note: string;
};

function middlePercentChange(
  legacyMiddle: number | null | undefined,
  adjustedMiddle: number | null | undefined,
): number | null {
  if (legacyMiddle == null || adjustedMiddle == null) return null;
  if (legacyMiddle === 0) return adjustedMiddle === 0 ? 0 : null;
  return ((adjustedMiddle - legacyMiddle) / legacyMiddle) * 100;
}

export function buildAdjustedDemandV2ComparisonReport(
  catalog: ForecastRealDataCatalogView,
  options?: {
    focusLabels?: readonly string[];
    topN?: number;
    purityDocument?: ForecastPurityProfilesDocument;
  },
): {
  kind: "forecast-adjusted-v2-comparison";
  generatedForCatalogKind: string;
  focus: ForecastAdjustedV2ComparisonRow[];
  topByAdjustedMiddle: ForecastAdjustedV2ComparisonRow[];
} {
  const v2 = buildAdjustedDemandV2Catalog(catalog, {
    purityDocument: options?.purityDocument,
  });
  const byLabel = new Map(v2.strings.map((row) => [row.stringLabel, row]));

  const toComparison = (row: ForecastAdjustedV2Row): ForecastAdjustedV2ComparisonRow => ({
    extension: row.extension,
    stringLabel: row.stringLabel,
    measuredDomainCount: row.measuredDomainCount,
    purityProfileId: row.purityProfileId,
    purityProfileLabel: row.purityProfileLabel,
    assumedPurityMiddle: row.purityRates.middle,
    morphologicalRisk: row.morphologicalRisk,
    status: row.status,
    legacyModern: row.legacyModern,
    adjustedDum: row.estimatedDum,
    middlePercentChange: middlePercentChange(
      row.legacyModern?.middle,
      row.estimatedDum?.middle,
    ),
    note: row.statusNote,
  });

  const focusLabels = options?.focusLabels ?? [
    "ion",
    "ent",
    "age",
    "ity",
    "king",
    "hop",
    "line",
    "hub",
    "ace",
    "indigenous",
  ];

  const focus: ForecastAdjustedV2ComparisonRow[] = [];
  for (const label of focusLabels) {
    const row = byLabel.get(label);
    if (row) focus.push(toComparison(row));
  }

  // Representative closed-brand strings from the catalog.
  const brandSamples = v2.strings
    .filter((row) => row.confirmedClosedBrand)
    .slice(0, 3)
    .map(toComparison);
  for (const sample of brandSamples) {
    if (!focus.some((row) => row.stringLabel === sample.stringLabel)) {
      focus.push(sample);
    }
  }

  const topN = options?.topN ?? 20;
  const topByAdjustedMiddle = [...v2.strings]
    .filter((row) => row.estimatedDum != null)
    .sort(
      (a, b) =>
        (b.estimatedDum?.middle ?? 0) - (a.estimatedDum?.middle ?? 0) ||
        a.stringLabel.localeCompare(b.stringLabel),
    )
    .slice(0, topN)
    .map(toComparison);

  return {
    kind: "forecast-adjusted-v2-comparison",
    generatedForCatalogKind: catalog.kind,
    focus,
    topByAdjustedMiddle,
  };
}

export function formatAdjustedV2ComparisonMarkdown(
  report: ReturnType<typeof buildAdjustedDemandV2ComparisonReport>,
): string {
  const lines: string[] = [];
  lines.push("# Adjusted V2 vs production Modern comparison");
  lines.push("");
  lines.push(
    "Planning-assumption Adjusted V2 (purity × Toyroom shelf multipliers) versus legacy exploratory Modern (raw demand × cross-era heuristic). Negative middle % change means Adjusted V2 is lower than production Modern.",
  );
  lines.push("");
  lines.push("## Focus strings");
  lines.push("");
  lines.push(
    "| Extension | Raw demand | Purity profile | Mid purity | Modern L/M/H | Adjusted V2 DUM L/M/H | Mid %Δ | Status |",
  );
  lines.push("| --- | ---: | --- | ---: | --- | --- | ---: | --- |");
  for (const row of report.focus) {
    const modern = row.legacyModern
      ? `${row.legacyModern.low.toLocaleString("en-US")} / ${row.legacyModern.middle.toLocaleString("en-US")} / ${row.legacyModern.high.toLocaleString("en-US")}`
      : "—";
    const adjusted = row.adjustedDum
      ? `${row.adjustedDum.low.toLocaleString("en-US")} / ${row.adjustedDum.middle.toLocaleString("en-US")} / ${row.adjustedDum.high.toLocaleString("en-US")}`
      : "—";
    const pct =
      row.middlePercentChange == null
        ? "—"
        : `${row.middlePercentChange >= 0 ? "+" : ""}${row.middlePercentChange.toFixed(1)}%`;
    lines.push(
      `| ${row.extension} | ${row.measuredDomainCount?.toLocaleString("en-US") ?? "—"} | ${row.purityProfileLabel}${row.morphologicalRisk ? " ⚠" : ""} | ${Math.round(row.assumedPurityMiddle * 100)}% | ${modern} | ${adjusted} | ${pct} | ${row.status} |`,
    );
  }
  lines.push("");
  lines.push("## Top 20 by Adjusted V2 middle estimate");
  lines.push("");
  lines.push(
    "| Rank | Extension | Raw demand | Profile | Adjusted V2 middle | Modern middle | Mid %Δ |",
  );
  lines.push("| ---: | --- | ---: | --- | ---: | ---: | ---: |");
  report.topByAdjustedMiddle.forEach((row, index) => {
    const pct =
      row.middlePercentChange == null
        ? "—"
        : `${row.middlePercentChange >= 0 ? "+" : ""}${row.middlePercentChange.toFixed(1)}%`;
    lines.push(
      `| ${index + 1} | ${row.extension} | ${row.measuredDomainCount?.toLocaleString("en-US") ?? "—"} | ${row.purityProfileLabel} | ${row.adjustedDum?.middle.toLocaleString("en-US") ?? "—"} | ${row.legacyModern?.middle.toLocaleString("en-US") ?? "—"} | ${pct} |`,
    );
  });
  lines.push("");
  return lines.join("\n");
}
