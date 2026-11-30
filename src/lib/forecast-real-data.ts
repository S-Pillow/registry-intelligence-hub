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

export type ForecastRealDataRowStatus =
  | "estimated"
  | "conversion_not_recommended"
  | "demand_unavailable";

export type ForecastRealDataStringView = Omit<
  ForecastStringView,
  "measuredDomainCount" | "status" | "scenarios"
> & {
  measuredDomainCount: number | null;
  status: ForecastRealDataRowStatus;
  scenarios: ForecastPublicationScenarioBand | null;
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
  /** Cohort benchmark applied to 2026 proposals (not string-specific history). */
  cohortBenchmark: ForecastPublicationScenarioBand | null;
  cohortSize: number;
  cohortMethod: string | null;
  historicLimitation: string;
};

export type ModernCalibration = {
  factors: { conservative: number; expected: number; optimistic: number } | null;
  sampleSize: number;
  note: string;
  /** Cross-era demand÷MRR ratios are not validated prospective factors. */
  classification?: "exploratory_heuristic";
};

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase();
}

function modernScenariosFromDemand(
  domainCount: number,
  compound: boolean,
  calibration: ModernCalibration | null,
): {
  status: ForecastRealDataRowStatus;
  scenarios: ForecastPublicationScenarioBand | null;
  factorNote: string;
} {
  if (!compound) {
    return {
      status: "conversion_not_recommended",
      scenarios: null,
      factorNote:
        "ActiveDNS matches measured, but conversion is reserved for word-like / compound labels (length ≥ 3).",
    };
  }
  if (!calibration?.factors) {
    return {
      status: "conversion_not_recommended",
      scenarios: null,
      factorNote:
        calibration?.note ??
        "Modern conversion factors are unavailable for this panel — legacy 0.8/1.9/3.2 factors are not applied to .com-inclusive counts without recalibration.",
    };
  }
  const f = calibration.factors;
  return {
    status: "estimated",
    scenarios: {
      low: Math.round(domainCount * f.conservative),
      middle: Math.round(domainCount * f.expected),
      high: Math.round(domainCount * f.optimistic),
    },
    factorNote: calibration.note,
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
  referencePanelTlds: string[];
  historic: HistoricMrrLookup | null;
  modernCalibration: ModernCalibration | null;
}): {
  models: ForecastRealDataStringView["models"];
  status: ForecastRealDataRowStatus;
  scenarios: ForecastPublicationScenarioBand | null;
  existingRegistryBase: ForecastExistingRegistryBase | null;
  activeModel: ForecastModelKind;
} {
  const {
    unit,
    confirmedClosedBrand,
    measuredCount,
    activednsSnapshotDate,
    referencePanelTlds,
    historic,
    modernCalibration,
  } = args;

  const panelNote = `ActiveDNS demand panel (${referencePanelTlds.map((t) => `.${t}`).join(", ")}). Observed DNS domains ≠ all registrations.`;

  let modern: ForecastModelResult;
  let status: ForecastRealDataRowStatus = "conversion_not_recommended";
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
    status = measuredCount == null ? "demand_unavailable" : "conversion_not_recommended";
  } else if (measuredCount == null) {
    modern = {
      kind: "modern",
      availability: "unavailable",
      scenarios: null,
      rationale:
        "No ActiveDNS measured count is available for this selected string. Missing evidence is not replaced with zero; the string remains listed as unavailable.",
      sourceDates: [],
      coverageNote: null,
    };
    status = "demand_unavailable";
  } else {
    const modernBand = modernScenariosFromDemand(
      measuredCount,
      unit.compoundWordCandidate,
      modernCalibration,
    );
    status = modernBand.status;
    scenarios = modernBand.scenarios;
    modern = {
      kind: "modern",
      // Usable numbers retained, but classified experimental: cross-era ratios ≠ validated predictors.
      availability: "experimental",
      scenarios: modernBand.scenarios,
      rationale: modernBand.scenarios
        ? `Exploratory heuristic: ActiveDNS panel suffix matches × ${modernCalibration!.factors!.conservative.toFixed(3)} / ${modernCalibration!.factors!.expected.toFixed(3)} / ${modernCalibration!.factors!.optimistic.toFixed(3)} (Low / Middle / High). ${modernBand.factorNote}`
        : modernBand.factorNote,
      sourceDates: [activednsSnapshotDate],
      coverageNote: panelNote,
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

  let historicModel: ForecastModelResult;
  if (historic?.cohortBenchmark && !confirmedClosedBrand) {
    historicModel = {
      kind: "historic",
      availability: "available",
      scenarios: { ...historic.cohortBenchmark },
      rationale: `Cohort reference benchmark (same Low/Middle/High for every non-brand string): ${historic.cohortSize} open/generic 2012-round registries at documented GA + ~4 years (${historic.cohortMethod}). Not an individually calibrated forecast for .${unit.stringLabel}, and not a claim that this proposed string already has historical registrations.`,
      sourceDates: [historic.sourceReportingPeriod, historic.asOfDate],
      coverageNote: existingRegistryBase
        ? `Separate existing-registry context: ${existingRegistryBase.totalDomains.toLocaleString("en-US")} domains for .${existingRegistryBase.tldAsciiLabel} as of ${existingRegistryBase.reportingPeriod}.`
        : null,
    };
  } else if (confirmedClosedBrand) {
    historicModel = {
      kind: "historic",
      availability: "unavailable",
      scenarios: null,
      rationale: "Historic cohort benchmark is not applied to confirmed closed-brand strings.",
      sourceDates: historic ? [historic.sourceReportingPeriod] : [],
      coverageNote: null,
    };
  } else {
    historicModel = {
      kind: "historic",
      availability: "unavailable",
      scenarios: null,
      rationale:
        historic?.historicLimitation ??
        "Historic cohort benchmark unavailable.",
      sourceDates: historic ? [historic.sourceReportingPeriod, historic.asOfDate] : [],
      coverageNote: null,
    };
  }

  let blend: ForecastModelResult;
  if (modern.scenarios && historicModel.scenarios) {
    blend = {
      kind: "blend",
      // Blend cannot claim more validity than its weaker input (exploratory Modern heuristic).
      availability: "experimental",
      scenarios: blendScenarios(modern.scenarios, historicModel.scenarios),
      rationale: `Equal-weight exploratory combination of Modern (demand × cross-era heuristic factors) and Historic (shared GA+4 cohort reference benchmark). Weights ${FORECAST_BLEND_WEIGHTS.modern}/${FORECAST_BLEND_WEIGHTS.historic}. Blend does not increase validity beyond its inputs: Modern is not a validated predictor, and Historic is not string-specific.`,
      sourceDates: [...modern.sourceDates, ...historicModel.sourceDates],
      coverageNote: null,
    };
  } else {
    blend = {
      kind: "blend",
      availability: "unavailable",
      scenarios: null,
      rationale:
        "Blend requires both Modern and Historic scenario bands with documented weights. Missing Modern and/or Historic evidence is not replaced with fabricated numbers. When shown, Blend does not imply greater validity than its inputs.",
      sourceDates: [],
      coverageNote: null,
    };
  }

  return {
    models: { modern, historic: historicModel, blend },
    status,
    scenarios: confirmedClosedBrand ? null : scenarios ?? historicModel.scenarios,
    existingRegistryBase,
    activeModel: modern.scenarios ? "modern" : historicModel.scenarios ? "historic" : "modern",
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
  modernCalibration?: ModernCalibration | null;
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
  const modernCalibration = options.modernCalibration ?? null;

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
  let measuredPresent = 0;

  for (const unit of units) {
    const confirmedClosedBrand = isConfirmedClosedBrandUnit(unit);
    const hasMeasured = options.measuredByLabel.has(unit.stringLabel);
    const measuredCount = hasMeasured ? options.measuredByLabel.get(unit.stringLabel)! : null;

    if (measuredCount == null) missingMeasured += 1;
    else {
      measuredPresent += 1;
      if (measuredCount === 0) zeroMeasured += 1;
    }

    const built = buildModelsForUnit({
      unit,
      confirmedClosedBrand,
      measuredCount,
      activednsSnapshotDate: options.activednsSnapshotDate,
      referencePanelTlds: options.referencePanelTlds,
      historic: options.historic ?? null,
      modernCalibration,
    });

    if (built.status === "estimated") estimated += 1;
    else notRecommended += 1;

    // Active display scenarios: prefer Modern; fall back to Historic benchmark when Modern conversion is withheld.
    const displayScenarios =
      built.models.modern.scenarios ??
      (built.status === "demand_unavailable" ? null : built.models.historic.scenarios);

    strings.push({
      stringLabel: unit.stringLabel,
      extension: `.${unit.stringLabel}`,
      measuredDomainCount: measuredCount,
      status: built.status,
      scenarios: confirmedClosedBrand ? null : displayScenarios,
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

  const modernHasScenarios = strings.some((s) => s.models.modern.scenarios != null);
  const historicAvailable = strings.some((s) => s.models.historic.availability === "available");
  const blendHasScenarios = strings.some((s) => s.models.blend.scenarios != null);

  const historicNote = historicAvailable
    ? `Historic Low/Middle/High are a shared cohort reference benchmark: p25/p50/p75 of ${options.historic?.cohortSize ?? 0} open/generic 2012-round registries at documented general availability + ~4 years (${options.historic?.cohortMethod}). The same band is applied to every non-brand proposed string — not individually calibrated forecasts.`
    : options.historic?.historicLimitation ??
      "Historic fourth-year cohort benchmark unavailable.";

  const modernNote = modernCalibration?.note
    ? modernCalibration.note
    : modernHasScenarios
      ? "Modern uses ActiveDNS demand × an exploratory conversion heuristic (not a validated predictor)."
      : "Modern conversion unavailable for the current demand panel; legacy 0.8/1.9/3.2 factors are not applied.";

  const conversionFactors = modernCalibration?.factors
    ? { ...modernCalibration.factors }
    : { ...FORECAST_CONVERSION_FACTORS };

  return {
    kind: FORECAST_REAL_DATA_KIND,
    schemaVersion: FORECAST_REAL_DATA_SCHEMA_VERSION,
    heading: "Experimental Registration Forecast — 2026",
    summary: {
      measuredStringCount: measuredPresent,
      estimatedStringCount: estimated,
      conversionNotRecommendedCount: notRecommended,
      zeroMeasuredDemandCount: zeroMeasured,
    },
    conversionFactors,
    publicScenarioLabels: { ...FORECAST_PUBLIC_SCENARIO_LABELS },
    snapshotDate: options.activednsSnapshotDate,
    referencePanelTlds: [...options.referencePanelTlds],
    sourceName: options.sourceName,
    sourceUrl: options.sourceUrl,
    attribution: options.attribution,
    sourcePreviewSha256: options.measuredDemandSourceId,
    sourceAggregateSha256: options.measuredDemandSourceId,
    disclaimer:
      "These figures are experimental estimates, not facts. Current strings come from ICANN String Confirmation Day. Measured matches count existing domains whose second-level names equal or literally end with the proposed string (ActiveDNS demand panel including .com when present). Historic values are a shared GA+4 cohort reference benchmark — not per-string history and not individually calibrated forecasts. Modern and Blend are exploratory heuristics; Blend does not imply greater validity than its inputs.",
    methodologySummary:
      "Universe: SCD selected/current strings (withdrawn excluded; deactivated originals kept as historical context; unmeasured strings retained as unavailable). Modern (exploratory): ActiveDNS demand-panel suffix matches × cross-era GA+4 MRR÷demand percentile ratios — not validated prospective factors (legacy 0.8/1.9/3.2 not applied to the .com-inclusive panel). Historic: shared p25/p50/p75 cohort reference benchmark from documented general availability + ~4 years. Blend (exploratory): equal-weight Modern/Historic when both bands exist; does not increase validity beyond inputs.",
    limitations: [
      coverage.coverageNote,
      `ActiveDNS panel TLDs: ${options.referencePanelTlds.map((t) => `.${t}`).join(", ")}.`,
      modernNote,
      historicNote,
      "Blend is unavailable when either Modern or Historic is unavailable — weights are not applied to fabricate a combined estimate. When shown, Blend remains exploratory and does not outrank its weaker input.",
      "Brand-designated strings retain measured matches but withhold registration scenarios.",
      ...(missingMeasured > 0
        ? [
            `${missingMeasured} selected current string(s) lacked ActiveDNS measured counts and are listed with demand unavailable (not zero-filled, not dropped).`,
          ]
        : []),
    ],
    strings,
    labelSet: strings.map((s) => s.stringLabel),
    applicationCoverage: coverage,
    modelAvailability: {
      modern: modernHasScenarios ? "experimental" : "unavailable",
      historic: historicAvailable ? "available" : "unavailable",
      blend: blendHasScenarios ? "experimental" : "unavailable",
    },
    modelNotes: {
      modern: modernNote,
      historic: historicNote,
      blend:
        "Equal-weight exploratory combination of Modern and Historic when both bands exist. Does not imply greater validity than an exploratory Modern heuristic plus a shared cohort benchmark.",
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

/**
 * Overview client payload: keep ranking/filter fields, drop per-string applicant
 * lists and unused model scenario bands so the RSC→client hydration stays reliable.
 */
export function slimForecastRealDataCatalogForOverview(
  catalog: ForecastRealDataCatalogView,
  activeModel: ForecastModelKind,
): ForecastRealDataCatalogView {
  return {
    ...catalog,
    strings: catalog.strings.map((row) => ({
      stringLabel: row.stringLabel,
      extension: row.extension,
      measuredDomainCount: row.measuredDomainCount,
      status: row.status,
      scenarios: row.models[activeModel].scenarios,
      brandDesignationObserved: row.brandDesignationObserved,
      contested: row.contested,
      origins: row.origins,
      sourceDetail: row.sourceDetail,
      applicantCount: row.applicantCount,
      applicantLegalNames: [],
      applicantHrefs: [],
      applicationIds: [],
      brandApplicationCount: row.brandApplicationCount,
      confirmedClosedBrand: row.confirmedClosedBrand,
      selectionModes: row.selectionModes,
      scdContentionStatus: row.scdContentionStatus,
      officialContentionSetIds: [],
      models: {
        modern: slimModelResult(row.models.modern, activeModel === "modern"),
        historic: slimModelResult(row.models.historic, activeModel === "historic"),
        blend: slimModelResult(row.models.blend, activeModel === "blend"),
      },
      activeModel,
      existingRegistryBase: null,
    })),
  };
}

function slimModelResult(
  model: ForecastModelResult,
  keepScenarios: boolean,
): ForecastModelResult {
  return {
    kind: model.kind,
    availability: model.availability,
    scenarios: keepScenarios ? model.scenarios : null,
    rationale: "",
    sourceDates: keepScenarios ? model.sourceDates : [],
    coverageNote: null,
  };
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
    cohortBenchmark: null,
    cohortSize: 0,
    cohortMethod: null,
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
