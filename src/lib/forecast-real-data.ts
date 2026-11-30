/**
 * RIH-FCAST-DATA-01 — SCD-driven real-data forecast projection.
 *
 * Universe: String Confirmation Day selected/current strings (not example lists).
 * Modern: ActiveDNS mid-panel suffix-demand evidence → Low/Middle/High.
 * Historic: approximate fourth-year MRR outcomes when adequate post-delegation
 *           history exists; otherwise explicitly unavailable (never fabricated).
 * Blend: only when both Modern and Historic middles are available and weights
 *        are documented; otherwise unavailable.
 *
 * Does not mutate the SHA-pinned production release artifact.
 */

import {
  resolveSelectedStringStatus,
  resolveScdContentionEvidenceStatus,
  type ApplicationScdContentionStatus,
  type ApplicationStringSelectionMode,
} from "@/lib/application-string-status";
import { applicantProfileHref } from "@/lib/applicant-intelligence";
import {
  FORECAST_PUBLIC_SCENARIO_LABELS,
  type ForecastCatalogView,
  type ForecastPublicationScenarioBand,
  type ForecastStringView,
} from "@/lib/forecast-publication-candidate";
import {
  FORECAST_CONVERSION_FACTORS,
  buildForecastUnits,
  estimateRegistrationsFromSuffixDemand,
  isCompoundWordCandidate,
  isConfirmedClosedBrandUnit,
  type ForecastUnit,
} from "@/lib/registration-forecast";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";

export const FORECAST_REAL_DATA_SCHEMA_VERSION = 1 as const;
export const FORECAST_REAL_DATA_KIND = "scd-real-data-forecast-v1" as const;

/** Documented Blend weights — only applied when both inputs are available. */
export const FORECAST_BLEND_WEIGHTS = {
  modern: 0.5,
  historic: 0.5,
} as const;

export type ForecastModelKind = "modern" | "historic" | "blend";

export type ForecastModelAvailability = "available" | "unavailable" | "experimental";

export type ForecastModelResult = {
  kind: ForecastModelKind;
  availability: ForecastModelAvailability;
  scenarios: ForecastPublicationScenarioBand | null;
  rationale: string;
  sourceDates: string[];
  coverageNote: string | null;
};

export type ForecastHistoricalContextEntry = {
  kind: "deactivated_original" | "withdrawn_application";
  stringLabel: string;
  applicationId: string;
  applicantLegalName: string;
  relatedCurrentString: string | null;
  note: string;
};

export type ForecastExistingRegistryBase = {
  tldAsciiLabel: string;
  totalDomains: number;
  reportingPeriod: string;
  /** Honest label: mature base ≠ fourth-year-from-delegation. */
  interpretation: "existing_registry_base_as_of_period";
};

export type ForecastRealDataStringView = ForecastStringView & {
  applicantCount: number;
  applicantLegalNames: string[];
  applicantHrefs: string[];
  applicationIds: string[];
  brandApplicationCount: number;
  confirmedClosedBrand: boolean;
  selectionModes: ApplicationStringSelectionMode[];
  scdContentionStatus: ApplicationScdContentionStatus | null;
  officialContentionSetIds: string[];
  models: {
    modern: ForecastModelResult;
    historic: ForecastModelResult;
    blend: ForecastModelResult;
  };
  /** Active model driving Low/Middle/High columns (Modern when available). */
  activeModel: ForecastModelKind;
  existingRegistryBase: ForecastExistingRegistryBase | null;
};

export type ForecastApplicationCoverage = {
  snapshotId: string;
  publishedAt: string;
  retrievedAt: string;
  isStringConfirmationDay: boolean;
  observedApplicationRecords: number;
  officialApplications: number | null;
  knownExcludedRecordCount: number;
  activeApplications: number;
  deactivatedApplications: number;
  withdrawnApplications: number;
  selectedCurrentStringCount: number;
  brandExcludedFromPrimaryRankings: number;
  unmatchedOfficialGap: number | null;
  coverageNote: string;
};

export type ForecastRealDataCatalogView = Omit<ForecastCatalogView, "strings"> & {
  kind: typeof FORECAST_REAL_DATA_KIND;
  schemaVersion: typeof FORECAST_REAL_DATA_SCHEMA_VERSION;
  applicationCoverage: ForecastApplicationCoverage;
  modelAvailability: {
    modern: ForecastModelAvailability;
    historic: ForecastModelAvailability;
    blend: ForecastModelAvailability;
  };
  modelNotes: {
    modern: string;
    historic: string;
    blend: string;
  };
  historicalContext: ForecastHistoricalContextEntry[];
  strings: ForecastRealDataStringView[];
  /** Measured counts map source identity (aggregate SHA or candidate SHA). */
  measuredDemandSourceId: string;
  activednsSnapshotDate: string;
};

export type MeasuredDemandRow = {
  stringLabel: string;
  domainCount: number;
};

export type HistoricMrrLookup = {
  /** As-of / source reporting period for the publication (e.g. 2026-06). */
  sourceReportingPeriod: string;
  asOfDate: string;
  /**
   * Exact-label lookup of totalDomains at the publication current period.
   * Used only as existing-registry context — not as Y+4 unless
   * `yearFourByLabel` supplies a calibrated observation.
   */
  existingBaseByLabel: ReadonlyMap<string, { totalDomains: number; reportingPeriod: string }>;
  /**
   * Approximate fourth-year registration counts when adequate post-delegation
   * history is present. Empty when the governing MRR publication lacks depth.
   */
  yearFourByLabel: ReadonlyMap<string, { totalDomains: number; reportingPeriod: string; method: string }>;
  historicLimitation: string;
};

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase();
}

function modernScenariosFromDemand(
  domainCount: number,
  compound: boolean,
): { status: "estimated" | "conversion_not_recommended"; scenarios: ForecastPublicationScenarioBand | null } {
  if (!compound) {
    return { status: "conversion_not_recommended", scenarios: null };
  }
  const range = estimateRegistrationsFromSuffixDemand(domainCount);
  return {
    status: "estimated",
    scenarios: {
      low: range.conservative,
      middle: range.expected,
      high: range.optimistic,
    },
  };
}

function blendScenarios(
  modern: ForecastPublicationScenarioBand,
  historic: ForecastPublicationScenarioBand,
): ForecastPublicationScenarioBand {
  const wM = FORECAST_BLEND_WEIGHTS.modern;
  const wH = FORECAST_BLEND_WEIGHTS.historic;
  const mix = (a: number, b: number) => Math.round(a * wM + b * wH);
  return {
    low: mix(modern.low, historic.low),
    middle: mix(modern.middle, historic.middle),
    high: mix(modern.high, historic.high),
  };
}

function sourceDetailForUnit(unit: ForecastUnit, confirmedClosedBrand: boolean): string {
  const bits: string[] = ["Recorded in an ICANN application (SCD selected/current string)"];
  if (confirmedClosedBrand) bits.push("Brand observed (all applications Brand-designated)");
  else if (unit.brandApplicationCount > 0) bits.push("Brand designation on some applications");
  if (unit.contested) bits.push("Contested");
  return bits.join(" · ");
}

/**
 * Build historical-context rows: deactivated originals (via selected replacements)
 * and withdrawn applications. These must not drive the current forecast universe.
 */
export function buildForecastHistoricalContext(
  document: RegistryApplicationsDocumentV2,
): ForecastHistoricalContextEntry[] {
  const out: ForecastHistoricalContextEntry[] = [];
  for (const app of document.applications) {
    const selected = resolveSelectedStringStatus(app);
    if (selected.selectionMode === "selected-replacement") {
      const original = normalizeLabel(selected.originalAppliedForString);
      const current = normalizeLabel(selected.selectedCurrentString);
      if (original && original !== current) {
        out.push({
          kind: "deactivated_original",
          stringLabel: original,
          applicationId: app.applicationId,
          applicantLegalName: app.applicant,
          relatedCurrentString: current,
          note: "Original applied-for string deactivated after String Confirmation Day selected replacement.",
        });
      }
    }
    if (app.applicationStatus === "Withdrawn" || selected.currentApplicationStatus === "Withdrawn") {
      out.push({
        kind: "withdrawn_application",
        stringLabel: normalizeLabel(selected.selectedCurrentString || selected.originalAppliedForString),
        applicationId: app.applicationId,
        applicantLegalName: app.applicant,
        relatedCurrentString: null,
        note: "Withdrawn application — excluded from the current forecast universe.",
      });
    }
  }
  out.sort((a, b) => {
    const k = a.kind.localeCompare(b.kind);
    if (k !== 0) return k;
    return a.stringLabel.localeCompare(b.stringLabel) || a.applicationId.localeCompare(b.applicationId);
  });
  return out;
}

export function buildApplicationCoverage(
  document: RegistryApplicationsDocumentV2,
  units: ForecastUnit[],
  brandExcludedCount: number,
): ForecastApplicationCoverage {
  let active = 0;
  let deactivated = 0;
  let withdrawn = 0;
  for (const app of document.applications) {
    const status = app.applicationStatus ?? "";
    if (status === "Active") active += 1;
    else if (status === "Deactivated") deactivated += 1;
    else if (status === "Withdrawn") withdrawn += 1;
  }
  const observed = document.observedApplicationRecords ?? document.applications.length;
  const official =
    typeof document.officialApplications === "number" ? document.officialApplications : null;
  const knownExcluded = Array.isArray(document.knownExcludedRecords)
    ? document.knownExcludedRecords.length
    : 0;
  const gap = official == null ? null : Math.max(0, official - observed);
  const isScd = document.snapshotId.includes("string-confirmation");
  const coverageNote =
    gap != null && gap > 0
      ? `Observed ${observed} of ${official} official ICANN application records (${knownExcluded} known-excluded). Gap of ${gap} is retained honestly — not forced into the forecast universe.`
      : `Observed ${observed} application records` +
        (official != null ? ` against ${official} official` : "") +
        (knownExcluded ? ` (${knownExcluded} known-excluded)` : "") +
        ".";

  return {
    snapshotId: document.snapshotId,
    publishedAt: document.publishedAt,
    retrievedAt: document.retrievedAt,
    isStringConfirmationDay: isScd,
    observedApplicationRecords: observed,
    officialApplications: official,
    knownExcludedRecordCount: knownExcluded,
    activeApplications: active,
    deactivatedApplications: deactivated,
    withdrawnApplications: withdrawn,
    selectedCurrentStringCount: units.length,
    brandExcludedFromPrimaryRankings: brandExcludedCount,
    unmatchedOfficialGap: gap,
    coverageNote,
  };
}

function buildModelsForUnit(args: {
  unit: ForecastUnit;
  confirmedClosedBrand: boolean;
  measuredCount: number | null;
  activednsSnapshotDate: string;
  historic: HistoricMrrLookup | null;
}): {
  models: ForecastRealDataStringView["models"];
  status: ForecastStringView["status"];
  scenarios: ForecastPublicationScenarioBand | null;
  existingRegistryBase: ForecastExistingRegistryBase | null;
  activeModel: ForecastModelKind;
} {
  const { unit, confirmedClosedBrand, measuredCount, activednsSnapshotDate, historic } = args;

  let modern: ForecastModelResult;
  let status: ForecastStringView["status"] = "conversion_not_recommended";
  let scenarios: ForecastPublicationScenarioBand | null = null;

  if (confirmedClosedBrand) {
    modern = {
      kind: "modern",
      availability: measuredCount == null ? "unavailable" : "experimental",
      scenarios: null,
      rationale:
        "Confirmed closed-brand use case (all applications Brand-designated). Measured ActiveDNS matches may still be shown; registration scenarios are withheld.",
      sourceDates: measuredCount == null ? [] : [activednsSnapshotDate],
      coverageNote:
        measuredCount == null
          ? "No ActiveDNS measured count joined for this label."
          : `Measured matches=${measuredCount}; scenarios withheld for brand-closed strings.`,
    };
  } else if (measuredCount == null) {
    modern = {
      kind: "modern",
      availability: "unavailable",
      scenarios: null,
      rationale:
        "No ActiveDNS mid-panel measured count is available for this selected string. Missing evidence is not replaced with zero.",
      sourceDates: [],
      coverageNote: null,
    };
  } else {
    const modernBand = modernScenariosFromDemand(measuredCount, unit.compoundWordCandidate);
    status = modernBand.status;
    scenarios = modernBand.scenarios;
    modern = {
      kind: "modern",
      availability: modernBand.scenarios ? "experimental" : "experimental",
      scenarios: modernBand.scenarios,
      rationale: modernBand.scenarios
        ? `ActiveDNS mid-panel suffix matches × experimental factors ${FORECAST_CONVERSION_FACTORS.conservative} / ${FORECAST_CONVERSION_FACTORS.expected} / ${FORECAST_CONVERSION_FACTORS.optimistic} (Low / Middle / High) for ${"approximately four years after launch"}. Factors remain experimental — not historically calibrated.`
        : "ActiveDNS matches measured, but experimental conversion is reserved for word-like / compound labels (length ≥ 3).",
      sourceDates: [activednsSnapshotDate],
      coverageNote:
        "Panel-limited (.net .org .info .biz .app .dev); .com not represented. Observed DNS domains ≠ all registrations.",
    };
  }

  let existingRegistryBase: ForecastExistingRegistryBase | null = null;
  if (historic) {
    const base = historic.existingBaseByLabel.get(unit.stringLabel);
    if (base) {
      existingRegistryBase = {
        tldAsciiLabel: unit.stringLabel,
        totalDomains: base.totalDomains,
        reportingPeriod: base.reportingPeriod,
        interpretation: "existing_registry_base_as_of_period",
      };
    }
  }

  const y4 = historic?.yearFourByLabel.get(unit.stringLabel) ?? null;
  let historicModel: ForecastModelResult;
  if (y4) {
    // Reproduce a Low/Middle/High band around the observed Y+4 point using the
    // same relative experimental spreads as Modern only when a real Y+4 point exists.
    const middle = y4.totalDomains;
    historicModel = {
      kind: "historic",
      availability: "available",
      scenarios: {
        low: Math.round(middle * (FORECAST_CONVERSION_FACTORS.conservative / FORECAST_CONVERSION_FACTORS.expected)),
        middle,
        high: Math.round(middle * (FORECAST_CONVERSION_FACTORS.optimistic / FORECAST_CONVERSION_FACTORS.expected)),
      },
      rationale: `Observed MRR total-domains near fourth year after delegation (${y4.method}).`,
      sourceDates: [y4.reportingPeriod],
      coverageNote: null,
    };
  } else {
    historicModel = {
      kind: "historic",
      availability: "unavailable",
      scenarios: null,
      rationale:
        historic?.historicLimitation ??
        "Approximate fourth-year historic benchmark unavailable — governing MRR publication lacks adequate post-delegation depth for this label.",
      sourceDates: historic ? [historic.sourceReportingPeriod, historic.asOfDate] : [],
      coverageNote: existingRegistryBase
        ? `An existing registry base of ${existingRegistryBase.totalDomains.toLocaleString("en-US")} domains is observed in MRR for .${existingRegistryBase.tldAsciiLabel} as of ${existingRegistryBase.reportingPeriod}; that mature base is not treated as a fourth-year forecast.`
        : null,
    };
  }

  let blend: ForecastModelResult;
  if (modern.scenarios && historicModel.scenarios) {
    blend = {
      kind: "blend",
      availability: "available",
      scenarios: blendScenarios(modern.scenarios, historicModel.scenarios),
      rationale: `Equal-weight blend of Modern and Historic middles (weights ${FORECAST_BLEND_WEIGHTS.modern} / ${FORECAST_BLEND_WEIGHTS.historic}).`,
      sourceDates: [...modern.sourceDates, ...historicModel.sourceDates],
      coverageNote: null,
    };
  } else {
    blend = {
      kind: "blend",
      availability: "unavailable",
      scenarios: null,
      rationale:
        "Blend requires both Modern and Historic scenario bands. Historic fourth-year evidence is missing for this string, so Blend is withheld rather than invented.",
      sourceDates: [],
      coverageNote: null,
    };
  }

  return {
    models: { modern, historic: historicModel, blend },
    status,
    scenarios,
    existingRegistryBase,
    activeModel: "modern",
  };
}

export function buildForecastRealDataCatalog(options: {
  document: RegistryApplicationsDocumentV2;
  measuredByLabel: ReadonlyMap<string, number>;
  measuredDemandSourceId: string;
  activednsSnapshotDate: string;
  referencePanelTlds: string[];
  sourceName: string;
  sourceUrl: string;
  attribution: string;
  historic?: HistoricMrrLookup | null;
}): ForecastRealDataCatalogView {
  const { document } = options;
  if (!document.snapshotId.includes("string-confirmation")) {
    throw new Error(
      `forecast-real-data requires a String Confirmation Day applications snapshot; got ${document.snapshotId}`,
    );
  }

  const units = buildForecastUnits(document);
  const brandUnits = units.filter((u) => isConfirmedClosedBrandUnit(u));
  const historicalContext = buildForecastHistoricalContext(document);
  const coverage = buildApplicationCoverage(document, units, brandUnits.length);
  const scdReady = resolveScdContentionEvidenceStatus(document);

  const selectionModesByLabel = new Map<string, Set<ApplicationStringSelectionMode>>();
  for (const app of document.applications) {
    const selected = resolveSelectedStringStatus(app);
    if (selected.selectionMode === "unresolved") continue;
    if (selected.currentApplicationStatus === "Withdrawn") continue;
    const label = normalizeLabel(selected.selectedCurrentString);
    if (!label) continue;
    const modes = selectionModesByLabel.get(label) ?? new Set();
    modes.add(selected.selectionMode);
    selectionModesByLabel.set(label, modes);
  }

  const strings: ForecastRealDataStringView[] = [];
  let estimated = 0;
  let notRecommended = 0;
  let zeroMeasured = 0;
  let missingMeasured = 0;

  for (const unit of units) {
    const confirmedClosedBrand = isConfirmedClosedBrandUnit(unit);
    const hasMeasured = options.measuredByLabel.has(unit.stringLabel);
    const measuredCount = hasMeasured ? options.measuredByLabel.get(unit.stringLabel)! : null;

    // Never fabricate a measured count when evidence is absent — omit from rankings.
    if (measuredCount == null) {
      missingMeasured += 1;
      continue;
    }
    if (measuredCount === 0) zeroMeasured += 1;

    const built = buildModelsForUnit({
      unit,
      confirmedClosedBrand,
      measuredCount,
      activednsSnapshotDate: options.activednsSnapshotDate,
      historic: options.historic ?? null,
    });

    const rowStatus = confirmedClosedBrand ? "conversion_not_recommended" : built.status;
    if (rowStatus === "estimated") estimated += 1;
    else notRecommended += 1;

    strings.push({
      stringLabel: unit.stringLabel,
      extension: `.${unit.stringLabel}`,
      measuredDomainCount: measuredCount,
      status: rowStatus,
      scenarios: confirmedClosedBrand ? null : built.scenarios,
      brandDesignationObserved: unit.brandApplicationCount > 0,
      contested: unit.contested,
      origins: ["applied-string"],
      sourceDetail: sourceDetailForUnit(unit, confirmedClosedBrand),
      applicantCount: unit.applicantCount,
      applicantLegalNames: unit.applicantLegalNames,
      applicantHrefs: unit.applicantLegalNames.map(applicantProfileHref),
      applicationIds: unit.applicationIds,
      brandApplicationCount: unit.brandApplicationCount,
      confirmedClosedBrand,
      selectionModes: [...(selectionModesByLabel.get(unit.stringLabel) ?? [])],
      scdContentionStatus:
        scdReady === "ready"
          ? unit.contested
            ? "contested"
            : "uncontested_in_scd_capture"
          : "unavailable",
      officialContentionSetIds: unit.officialContentionSetIds,
      models: built.models,
      activeModel: built.activeModel,
      existingRegistryBase: built.existingRegistryBase,
    });
  }

  strings.sort((a, b) => a.stringLabel.localeCompare(b.stringLabel));

  const historicAvailable = strings.some((s) => s.models.historic.availability === "available");
  const blendAvailable = strings.some((s) => s.models.blend.availability === "available");

  const historicNote =
    options.historic?.historicLimitation ??
    "Historic fourth-year model unavailable: governing ICANN MRR market-baseline publication does not provide adequate post-delegation history.";

  return {
    kind: FORECAST_REAL_DATA_KIND,
    schemaVersion: FORECAST_REAL_DATA_SCHEMA_VERSION,
    heading: "Experimental Registration Forecast — 2026",
    summary: {
      measuredStringCount: strings.length,
      estimatedStringCount: estimated,
      conversionNotRecommendedCount: notRecommended,
      zeroMeasuredDemandCount: zeroMeasured,
    },
    conversionFactors: { ...FORECAST_CONVERSION_FACTORS },
    publicScenarioLabels: { ...FORECAST_PUBLIC_SCENARIO_LABELS },
    snapshotDate: options.activednsSnapshotDate,
    referencePanelTlds: [...options.referencePanelTlds],
    sourceName: options.sourceName,
    sourceUrl: options.sourceUrl,
    attribution: options.attribution,
    sourcePreviewSha256: options.measuredDemandSourceId,
    sourceAggregateSha256: options.measuredDemandSourceId,
    disclaimer:
      "These figures are experimental estimates, not facts. Current strings come from ICANN String Confirmation Day. Measured matches count existing domains whose second-level names equal or literally end with the proposed string (ActiveDNS mid-panel). Historic fourth-year outcomes and Blend are shown only when source evidence exists — never invented.",
    methodologySummary:
      "Universe: SCD selected/current strings (withdrawn excluded; deactivated originals kept as historical context). Modern: ActiveDNS mid-panel suffix-demand × experimental 0.8 / 1.9 / 3.2 factors when the label is word-like. Historic: approximate fourth-year MRR total-domains when post-delegation coverage exists; otherwise unavailable. Blend: equal-weight Modern/Historic only when both bands exist.",
    limitations: [
      coverage.coverageNote,
      "ActiveDNS mid-panel excludes .com and other TLDs; counts understate broader suffix demand.",
      "Modern conversion factors are experimental and not historically calibrated against fourth-year MRR outcomes.",
      historicNote,
      "Blend is unavailable when Historic is unavailable — weights are not applied to fabricate a combined estimate.",
      "Brand-designated strings retain measured matches but withhold registration scenarios.",
      ...(missingMeasured > 0
        ? [
            `${missingMeasured} selected current string(s) lacked ActiveDNS measured counts and were omitted from numeric rankings (not zero-filled).`,
          ]
        : []),
    ],
    strings,
    labelSet: strings.map((s) => s.stringLabel),
    applicationCoverage: coverage,
    modelAvailability: {
      modern: "experimental",
      historic: historicAvailable ? "available" : "unavailable",
      blend: blendAvailable ? "available" : "unavailable",
    },
    modelNotes: {
      modern:
        "ActiveDNS-measured current domain-name demand with experimental Low/Middle/High conversion.",
      historic: historicNote,
      blend:
        "Equal-weight combination of Modern and Historic, only when both scenario bands exist for the string.",
    },
    historicalContext,
    measuredDemandSourceId: options.measuredDemandSourceId,
    activednsSnapshotDate: options.activednsSnapshotDate,
  };
}

export function isForecastRealDataCatalog(
  value: ForecastCatalogView | ForecastRealDataCatalogView,
): value is ForecastRealDataCatalogView {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    (value as ForecastRealDataCatalogView).kind === FORECAST_REAL_DATA_KIND
  );
}

/** Empty historic lookup documenting the MRR depth limitation (no fabricated Y+4). */
export function unavailableHistoricMrrLookup(meta: {
  sourceReportingPeriod: string;
  asOfDate: string;
  existingBaseByLabel?: ReadonlyMap<string, { totalDomains: number; reportingPeriod: string }>;
  limitation: string;
}): HistoricMrrLookup {
  return {
    sourceReportingPeriod: meta.sourceReportingPeriod,
    asOfDate: meta.asOfDate,
    existingBaseByLabel: meta.existingBaseByLabel ?? new Map(),
    yearFourByLabel: new Map(),
    historicLimitation: meta.limitation,
  };
}

export function measuredMapFromAggregateStrings(
  rows: ReadonlyArray<{ stringLabel: string; domainCount: number }>,
): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(normalizeLabel(row.stringLabel), row.domainCount);
  }
  return map;
}

export { isCompoundWordCandidate };
