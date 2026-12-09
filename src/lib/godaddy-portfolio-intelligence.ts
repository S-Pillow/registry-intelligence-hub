/**
 * VI-04 / VI-04-M GoDaddy Portfolio Intelligence — deterministic compact view model.
 * Scope, Forecast eligibility, and status evidence must stay internally consistent.
 */

import {
  buildApplicantIntelligenceProfile,
  applicantProfileHref,
  type ApplicantIntelligenceProfile,
} from "@/lib/applicant-intelligence";
import {
  GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
  type ParticipantOverlays,
} from "@/lib/participant-intelligence";

export { GODADDY_FOCAL_APPLICANT_LEGAL_NAME };
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";
import type { EvaluatedMainRspArtifact } from "@/lib/icann-evaluated-rsp";
import type { OrganizationConcentrationModel } from "@/lib/organization-concentration";
import type { OrganizationContentionPairModel } from "@/lib/organization-contention-pairs";
import type {
  ForecastAdjustedV2CatalogView,
  ForecastAdjustedV2Row,
  ForecastAdjustedV2RowStatus,
} from "@/lib/forecast-adjusted-demand-v2";
import { normalizeForecastLabel, forecastDetailHref } from "@/lib/forecast-routes";
import { contentionPageHref, contentionSetHref } from "@/lib/contention-intelligence";
import {
  buildOrganizationIntelligenceProfile,
  organizationProfileHref,
  type OrganizationIntelligenceProfile,
  type OrganizationPortfolioRow,
} from "@/lib/organization-intelligence";
import type { OrganizationResolutionSnapshot } from "@/organization-resolution-2026/types";
import {
  resolveScdContentionEvidenceStatus,
  type ApplicationScdContentionStatus,
  type ApplicationStringSelectionMode,
} from "@/lib/application-string-status";
import type { ChangeIntelFeedState, ChangeIntelPresentationFeedState } from "@/change-intel/types";

export const GODADDY_PORTFOLIO_ROUTE = "/godaddy";
export const GODADDY_ORG_KEY = "godaddy-registry-services";

/** Unified portfolio application grain used for composition / forecast / explorer. */
export type GodaddyPortfolioAppRow = {
  applicationId: string;
  applicantLegalName: string;
  originalAppliedForString: string;
  selectedCurrentString: string;
  selectedReplacementApplicationId: string | null;
  replacementStringLabel: string | null;
  selectionMode: ApplicationStringSelectionMode;
  selectionUnresolvedReason: string | null;
  currentApplicationStatus: string | null;
  applicationStatus: string | null;
  inInitialContention: boolean;
  officialContentionSetIds: string[];
  scdContentionStatus: ApplicationScdContentionStatus;
  competitorCount: number;
  officialAwardOutcome: string;
  contentionSetHref: string | null;
  exploreHref: string;
};

export type GodaddyPortfolioComposition = {
  applicationsFiled: number;
  distinctOriginalStrings: number;
  distinctSelectedCurrentStrings: number;
  confirmedRelatedApplicantEntities: number;
  applicationsInOfficialInitialContention: number;
  distinctOfficialContentionSetsTouched: number;
  /** Null when official contention overlay is unavailable (not an authoritative zero). */
  portfolioExposureShare: number | null;
  /** Null when official set population denominator is unavailable. */
  roundFootprintShare: number | null;
  officialSetPopulation: number | null;
  contentionOverlayAvailable: boolean;
  withdrawnOrDeactivatedApplications: number;
  /** Null when award outcomes are unsupported in this publication. */
  awardedApplications: number | null;
  awardOutcomesSupported: boolean;
};

export type GodaddyCompositionSegment = {
  id: string;
  label: string;
  count: number;
  share: number;
};

export type GodaddyCounterpartRow = {
  kind: "applicant" | "organization";
  name: string;
  sharedSetCount: number;
  focalSetCount: number;
  /** Null when the counterpart's distinct set population cannot be established. */
  counterpartSetCount: number | null;
  jaccard: number | null;
  profileHref: string;
  drilldownHref: string;
};

export type GodaddyForecastJoinStatus =
  | "estimated"
  | "demand_unavailable"
  | "excluded_brand"
  | "conversion_not_recommended"
  | "unmatched"
  | "incompatible"
  | "ineligible_withdrawn"
  | "ineligible_unresolved";

export type GodaddyCurrentContentionEvidence =
  | "contested"
  | "uncontested"
  | "unknown"
  | "withdrawn"
  | "unresolved";

export type GodaddyForecastStringJoin = {
  selectedCurrentString: string;
  forecastStatus: GodaddyForecastJoinStatus;
  estimatedDum: { low: number; middle: number; high: number } | null;
  /** Current SCD / string-status contention evidence for this selected string. */
  currentContentionEvidence: GodaddyCurrentContentionEvidence;
  /** Forecast catalog's own contested flag (Forecast-snapshot evidence). */
  forecastSnapshotContested: boolean | null;
  forecastHref: string | null;
  statusNote: string;
  matchedApplicationIds: string[];
};

export type GodaddyForecastPortfolioModel = {
  status: "available" | "unavailable";
  reason: string | null;
  snapshotDate: string | null;
  measuredDemandSourceId: string | null;
  includedDistinctStrings: number;
  eligibleDistinctStrings: number;
  estimatedStringCount: number;
  unestimatedStringCount: number;
  ineligibleStringCount: number;
  totals: { low: number; middle: number; high: number } | null;
  /** Share of modeled middle DUM with current contested evidence. */
  contestedMiddleShare: number | null;
  uncontestedMiddleShare: number | null;
  unknownContentionMiddleShare: number | null;
  contentionEvidenceBasis: "current-scd" | "unavailable";
  forecastSnapshotContestedMiddleShare: number | null;
  topContributors: Array<{
    stringLabel: string;
    low: number;
    middle: number;
    high: number;
    shareOfMiddle: number;
    forecastHref: string | null;
  }>;
  joins?: GodaddyForecastStringJoin[];
  disclaimer: string;
};

export type GodaddyExplorerRow = {
  applicationId: string;
  selectedCurrentString: string;
  originalAppliedForString: string;
  replacementContext: string | null;
  applicantLegalName: string;
  applicationStatus: string | null;
  inInitialContention: boolean;
  scdContentionStatus: string;
  competitorCount: number;
  officialAwardOutcome: string;
  forecastStatus: GodaddyForecastJoinStatus;
  estimatedDumMiddle: number | null;
  contentionSetHref: string | null;
  forecastHref: string | null;
  exploreHref: string;
};

export type GodaddyPortfolioViewModel = {
  focalApplicantLegalName: string;
  observedAt: string;
  applicationSnapshotId: string;
  scope: {
    mode: "focal-applicant" | "focal-plus-confirmed-org";
    limitation: string | null;
    includedLegalEntities: Array<{
      legalName: string;
      role: "focal" | "confirmed-related";
      applicationCount: number;
      profileHref: string;
    }>;
    organizationAvailable: boolean;
    organizationName: string | null;
    organizationProfileHref: string | null;
    organizationSnapshotHash: string | null;
  };
  composition: GodaddyPortfolioComposition;
  compositionSegments: GodaddyCompositionSegment[];
  largestContentionSets: Array<{
    setId: string;
    applicationCount: number;
    href: string;
  }>;
  applicantCounterparts: GodaddyCounterpartRow[];
  organizationCounterparts: GodaddyCounterpartRow[];
  forecast: GodaddyForecastPortfolioModel;
  explorerRows: GodaddyExplorerRow[];
  changeIntel: {
    freshnessState: string | null;
    primaryMessage: string | null;
    changesHref: string;
  };
  hrefs: {
    contentionGodaddy: string;
    competitiveLandscape: string;
    applicantProfile: string;
    organizationProfile: string | null;
    forecastOverview: string;
    changes: string;
  };
  identityEvidenceInspectable: boolean;
};

function roundShare(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function jaccard(shared: number, a: number, b: number): number | null {
  if (!Number.isFinite(shared) || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (a < 0 || b < 0 || shared < 0) return null;
  const union = a + b - shared;
  if (union <= 0) return null;
  return roundShare(shared / union);
}

function isWithdrawnStatus(status: string | null | undefined): boolean {
  const s = (status ?? "").toLowerCase();
  return s.includes("withdraw") || s.includes("deactivat");
}

function setsForApplicantNames(
  document: RegistryApplicationsDocumentV2,
  applicantNames: ReadonlySet<string>,
): Set<string> {
  const sets = new Set<string>();
  for (const app of document.applications) {
    if (!applicantNames.has(app.applicant)) continue;
    const oc = app.officialContention;
    if (oc?.membershipPresent) {
      for (const id of oc.officialContentionSetIds) sets.add(id);
    }
  }
  return sets;
}

function setsForApplicant(
  document: RegistryApplicationsDocumentV2,
  applicantLegalName: string,
): Set<string> {
  return setsForApplicantNames(document, new Set([applicantLegalName]));
}

function organizationPinCompatible(
  document: RegistryApplicationsDocumentV2,
  orgSnapshot: OrganizationResolutionSnapshot,
): boolean {
  const pinHash = orgSnapshot.applicationPublicationPin?.applicationGraphContentSha256;
  const docPin = document.bundleManifest?.applicationGraphContentSha256 ?? document.snapshotContentHash;
  if (!pinHash || !docPin) return false;
  return pinHash === docPin;
}

function toPortfolioAppRow(
  row: OrganizationPortfolioRow | (ApplicantIntelligenceProfile["portfolio"][number] & {
    applicantLegalName?: string;
  }),
  applicantLegalName: string,
): GodaddyPortfolioAppRow {
  return {
    applicationId: row.applicationId,
    applicantLegalName,
    originalAppliedForString: row.originalAppliedForString,
    selectedCurrentString: row.selectedCurrentString,
    selectedReplacementApplicationId: row.selectedReplacementApplicationId,
    replacementStringLabel: row.replacementStringLabel,
    selectionMode: row.selectionMode,
    selectionUnresolvedReason: row.selectionUnresolvedReason,
    currentApplicationStatus: row.currentApplicationStatus,
    applicationStatus: row.applicationStatus,
    inInitialContention: row.inInitialContention,
    officialContentionSetIds: row.officialContentionSetIds,
    scdContentionStatus: row.scdContentionStatus,
    competitorCount: row.competitors.length,
    officialAwardOutcome: row.officialAwardOutcome,
    contentionSetHref: row.contentionSetHref,
    exploreHref: row.exploreHref,
  };
}

function dedupePortfolioByApplicationId(rows: GodaddyPortfolioAppRow[]): GodaddyPortfolioAppRow[] {
  const seen = new Set<string>();
  const out: GodaddyPortfolioAppRow[] = [];
  for (const row of rows) {
    if (seen.has(row.applicationId)) continue;
    seen.add(row.applicationId);
    out.push(row);
  }
  return out;
}

function currentContentionEvidence(row: GodaddyPortfolioAppRow): GodaddyCurrentContentionEvidence {
  if (row.selectionMode === "unresolved" || row.scdContentionStatus === "unresolved") {
    return "unresolved";
  }
  if (
    isWithdrawnStatus(row.currentApplicationStatus)
    || row.scdContentionStatus === "n/a_withdrawn"
  ) {
    return "withdrawn";
  }
  if (row.scdContentionStatus === "contested") return "contested";
  if (row.scdContentionStatus === "uncontested_in_scd_capture") return "uncontested";
  return "unknown";
}

function mapForecastCatalogStatus(status: ForecastAdjustedV2RowStatus): GodaddyForecastJoinStatus {
  return status;
}

function forecastIdentityCompatible(
  hit: ForecastAdjustedV2Row,
  portfolioAppIds: ReadonlySet<string>,
): boolean {
  if (hit.applicationIds.length === 0) return false;
  for (const id of hit.applicationIds) {
    if (portfolioAppIds.has(id)) return true;
    if (id.endsWith("-R") && portfolioAppIds.has(id.slice(0, -2))) return true;
    if (portfolioAppIds.has(`${id}-R`)) return true;
  }
  return false;
}

/**
 * Join distinct eligible selected/current strings to Adjusted V2.
 * Withdrawn / unresolved selections are classified ineligible; missing estimates stay unknown.
 */
export function buildForecastJoins(
  portfolio: GodaddyPortfolioAppRow[],
  catalog: ForecastAdjustedV2CatalogView | null,
): {
  joins: GodaddyForecastStringJoin[];
  bySelected: Map<string, GodaddyForecastStringJoin>;
} {
  const bySelected = new Map<string, GodaddyForecastStringJoin>();
  const catalogByLabel = new Map<string, ForecastAdjustedV2Row>();
  if (catalog) {
    for (const row of catalog.strings) {
      catalogByLabel.set(normalizeForecastLabel(row.stringLabel), row);
    }
  }

  // Group applications by selected/current label (dedupe grain for forecast).
  const appsByLabel = new Map<string, GodaddyPortfolioAppRow[]>();
  for (const row of portfolio) {
    const label = normalizeForecastLabel(row.selectedCurrentString);
    if (!label) continue;
    const list = appsByLabel.get(label) ?? [];
    list.push(row);
    appsByLabel.set(label, list);
  }

  for (const [label, apps] of appsByLabel) {
    const portfolioAppIds = new Set<string>();
    for (const app of apps) {
      portfolioAppIds.add(app.applicationId);
      if (app.selectedReplacementApplicationId) {
        portfolioAppIds.add(app.selectedReplacementApplicationId);
      }
    }

    // Prefer Active / non-withdrawn row for contention evidence; else first.
    const evidenceRow =
      apps.find(
        (a) =>
          a.selectionMode !== "unresolved"
          && !isWithdrawnStatus(a.currentApplicationStatus)
          && a.scdContentionStatus !== "n/a_withdrawn",
      ) ?? apps[0]!;
    const evidence = currentContentionEvidence(evidenceRow);

    const allWithdrawn = apps.every(
      (a) =>
        isWithdrawnStatus(a.currentApplicationStatus) || a.scdContentionStatus === "n/a_withdrawn",
    );
    const allUnresolved = apps.every((a) => a.selectionMode === "unresolved");

    if (allWithdrawn) {
      bySelected.set(label, {
        selectedCurrentString: label,
        forecastStatus: "ineligible_withdrawn",
        estimatedDum: null,
        currentContentionEvidence: "withdrawn",
        forecastSnapshotContested: null,
        forecastHref: null,
        statusNote: "Withdrawn or deactivated selected/current string — excluded from portfolio DUM.",
        matchedApplicationIds: [...portfolioAppIds],
      });
      continue;
    }

    if (allUnresolved) {
      bySelected.set(label, {
        selectedCurrentString: label,
        forecastStatus: "ineligible_unresolved",
        estimatedDum: null,
        currentContentionEvidence: "unresolved",
        forecastSnapshotContested: null,
        forecastHref: null,
        statusNote: "Unresolved selected/current string identity — excluded from portfolio DUM.",
        matchedApplicationIds: [...portfolioAppIds],
      });
      continue;
    }

    if (!catalog) {
      bySelected.set(label, {
        selectedCurrentString: label,
        forecastStatus: "incompatible",
        estimatedDum: null,
        currentContentionEvidence: evidence,
        forecastSnapshotContested: null,
        forecastHref: null,
        statusNote: "Forecast catalog unavailable for this session.",
        matchedApplicationIds: [...portfolioAppIds],
      });
      continue;
    }

    const hit = catalogByLabel.get(label);
    if (!hit) {
      bySelected.set(label, {
        selectedCurrentString: label,
        forecastStatus: "unmatched",
        estimatedDum: null,
        currentContentionEvidence: evidence,
        forecastSnapshotContested: null,
        forecastHref: null,
        statusNote: "No matching Adjusted V2 catalog string for this selected/current label.",
        matchedApplicationIds: [...portfolioAppIds],
      });
      continue;
    }

    if (!forecastIdentityCompatible(hit, portfolioAppIds)) {
      bySelected.set(label, {
        selectedCurrentString: label,
        forecastStatus: "incompatible",
        estimatedDum: null,
        currentContentionEvidence: evidence,
        forecastSnapshotContested: hit.contested,
        forecastHref: null,
        statusNote:
          "Forecast catalog string label matched but application identity is incompatible with this portfolio publication.",
        matchedApplicationIds: [...portfolioAppIds],
      });
      continue;
    }

    const estimated =
      hit.status === "estimated" && hit.estimatedDum
        ? {
            low: hit.estimatedDum.low,
            middle: hit.estimatedDum.middle,
            high: hit.estimatedDum.high,
          }
        : null;

    bySelected.set(label, {
      selectedCurrentString: label,
      forecastStatus: mapForecastCatalogStatus(hit.status),
      estimatedDum: estimated,
      currentContentionEvidence: evidence,
      forecastSnapshotContested: hit.contested,
      forecastHref: forecastDetailHref(label),
      statusNote: hit.statusNote,
      matchedApplicationIds: [...portfolioAppIds],
    });
  }

  return { joins: [...bySelected.values()], bySelected };
}

export function buildForecastPortfolio(
  joins: GodaddyForecastStringJoin[],
  catalog: ForecastAdjustedV2CatalogView | null,
): GodaddyForecastPortfolioModel {
  const disclaimer =
    "Conditional experimental four-year registration scenarios for included eligible strings, assuming all are awarded and launched under existing planning assumptions. Not a validated portfolio forecast, award-adjusted estimate, revenue, ROI, or statistical confidence interval. Overlapping demand and cross-string cannibalization are not modeled.";

  const ineligible = joins.filter(
    (j) =>
      j.forecastStatus === "ineligible_withdrawn"
      || j.forecastStatus === "ineligible_unresolved",
  );
  const eligible = joins.filter(
    (j) =>
      j.forecastStatus !== "ineligible_withdrawn"
      && j.forecastStatus !== "ineligible_unresolved",
  );
  const estimated = eligible.filter((j) => j.forecastStatus === "estimated" && j.estimatedDum);

  const empty = (reason: string): GodaddyForecastPortfolioModel => ({
    status: "unavailable",
    reason,
    snapshotDate: catalog?.snapshotDate ?? null,
    measuredDemandSourceId: catalog?.measuredDemandSourceId ?? null,
    includedDistinctStrings: joins.length,
    eligibleDistinctStrings: eligible.length,
    estimatedStringCount: 0,
    unestimatedStringCount: eligible.length,
    ineligibleStringCount: ineligible.length,
    totals: null,
    contestedMiddleShare: null,
    uncontestedMiddleShare: null,
    unknownContentionMiddleShare: null,
    contentionEvidenceBasis: "unavailable",
    forecastSnapshotContestedMiddleShare: null,
    topContributors: [],
    disclaimer,
  });

  if (!catalog) {
    return empty("Adjusted V2 Forecast catalog is unavailable or not activated for this session.");
  }

  if (estimated.length === 0) {
    return empty(
      eligible.length === 0
        ? "No eligible selected/current strings remain for experimental portfolio registration scenarios."
        : "No estimable Adjusted V2 strings in the eligible portfolio population (missing estimates are unknown, not zero).",
    );
  }

  let low = 0;
  let middle = 0;
  let high = 0;
  let contestedMiddle = 0;
  let uncontestedMiddle = 0;
  let unknownMiddle = 0;
  let forecastSnapshotContestedMiddle = 0;

  for (const j of estimated) {
    const dum = j.estimatedDum!;
    low += dum.low;
    middle += dum.middle;
    high += dum.high;
    if (j.currentContentionEvidence === "contested") contestedMiddle += dum.middle;
    else if (j.currentContentionEvidence === "uncontested") uncontestedMiddle += dum.middle;
    else unknownMiddle += dum.middle;
    if (j.forecastSnapshotContested === true) forecastSnapshotContestedMiddle += dum.middle;
  }

  const topContributors = estimated
    .slice()
    .sort(
      (a, b) =>
        (b.estimatedDum?.middle ?? 0) - (a.estimatedDum?.middle ?? 0)
        || a.selectedCurrentString.localeCompare(b.selectedCurrentString),
    )
    .slice(0, 5)
    .map((j) => ({
      stringLabel: j.selectedCurrentString,
      low: j.estimatedDum!.low,
      middle: j.estimatedDum!.middle,
      high: j.estimatedDum!.high,
      shareOfMiddle: middle > 0 ? roundShare(j.estimatedDum!.middle / middle) : 0,
      forecastHref: j.forecastHref ?? forecastDetailHref(j.selectedCurrentString),
    }));

  return {
    status: "available",
    reason: null,
    snapshotDate: catalog.snapshotDate,
    measuredDemandSourceId: catalog.measuredDemandSourceId,
    includedDistinctStrings: joins.length,
    eligibleDistinctStrings: eligible.length,
    estimatedStringCount: estimated.length,
    unestimatedStringCount: eligible.length - estimated.length,
    ineligibleStringCount: ineligible.length,
    totals: { low, middle, high },
    contestedMiddleShare: middle > 0 ? roundShare(contestedMiddle / middle) : null,
    uncontestedMiddleShare: middle > 0 ? roundShare(uncontestedMiddle / middle) : null,
    unknownContentionMiddleShare: middle > 0 ? roundShare(unknownMiddle / middle) : null,
    contentionEvidenceBasis: "current-scd",
    forecastSnapshotContestedMiddleShare:
      middle > 0 ? roundShare(forecastSnapshotContestedMiddle / middle) : null,
    topContributors,
    disclaimer,
  };
}

function compositionSegments(portfolio: GodaddyPortfolioAppRow[]): GodaddyCompositionSegment[] {
  let currentlyContested = 0;
  let currentlyUncontested = 0;
  let withdrawn = 0;
  let unresolved = 0;
  let unavailable = 0;
  let other = 0;

  for (const row of portfolio) {
    if (
      isWithdrawnStatus(row.currentApplicationStatus)
      || row.scdContentionStatus === "n/a_withdrawn"
    ) {
      withdrawn += 1;
    } else if (row.selectionMode === "unresolved" || row.scdContentionStatus === "unresolved") {
      unresolved += 1;
    } else if (row.scdContentionStatus === "contested") {
      currentlyContested += 1;
    } else if (row.scdContentionStatus === "uncontested_in_scd_capture") {
      currentlyUncontested += 1;
    } else if (row.scdContentionStatus === "unavailable") {
      unavailable += 1;
    } else {
      other += 1;
    }
  }

  const total = Math.max(1, portfolio.length);
  const raw = [
    {
      id: "currently_contested",
      label: "Currently contested (SCD evidence)",
      count: currentlyContested,
    },
    {
      id: "currently_uncontested",
      label: "Currently uncontested at SCD capture (not an award)",
      count: currentlyUncontested,
    },
    { id: "withdrawn", label: "Withdrawn or deactivated", count: withdrawn },
    { id: "unresolved", label: "Unresolved selection", count: unresolved },
    { id: "scd_unavailable", label: "Current contention evidence unavailable", count: unavailable },
    { id: "other", label: "Other status", count: other },
  ];
  return raw
    .filter((r) => r.count > 0)
    .map((r) => ({ ...r, share: roundShare(r.count / total) }));
}

function emptyComposition(): GodaddyPortfolioComposition {
  return {
    applicationsFiled: 0,
    distinctOriginalStrings: 0,
    distinctSelectedCurrentStrings: 0,
    confirmedRelatedApplicantEntities: 0,
    applicationsInOfficialInitialContention: 0,
    distinctOfficialContentionSetsTouched: 0,
    portfolioExposureShare: null,
    roundFootprintShare: null,
    officialSetPopulation: null,
    contentionOverlayAvailable: false,
    withdrawnOrDeactivatedApplications: 0,
    awardedApplications: null,
    awardOutcomesSupported: false,
  };
}

/**
 * Build the compact GoDaddy Portfolio Intelligence view model.
 */
export function buildGodaddyPortfolioViewModel(input: {
  document: RegistryApplicationsDocumentV2;
  overlays: ParticipantOverlays;
  rspArtifact: EvaluatedMainRspArtifact;
  organizationSnapshot?: OrganizationResolutionSnapshot | null;
  organizationConcentration: OrganizationConcentrationModel | null;
  organizationContentionPairs: OrganizationContentionPairModel | null;
  forecastCatalog: ForecastAdjustedV2CatalogView | null;
  changeFeed?: ChangeIntelFeedState | ChangeIntelPresentationFeedState;
  officialContentionSetCount?: number | null;
}): GodaddyPortfolioViewModel {
  const {
    document,
    overlays,
    rspArtifact,
    organizationSnapshot = null,
    organizationConcentration,
    organizationContentionPairs,
    forecastCatalog,
  } = input;

  const lookup = buildApplicantIntelligenceProfile(
    document,
    overlays,
    rspArtifact,
    GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
  );

  if (!lookup.found) {
    return {
      focalApplicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
      observedAt: document.checkedAt || document.publishedAt,
      applicationSnapshotId: document.snapshotId,
      scope: {
        mode: "focal-applicant",
        limitation: "Focal Applicant Registry Services, LLC was not found in the active publication.",
        includedLegalEntities: [],
        organizationAvailable: false,
        organizationName: null,
        organizationProfileHref: null,
        organizationSnapshotHash: null,
      },
      composition: emptyComposition(),
      compositionSegments: [],
      largestContentionSets: [],
      applicantCounterparts: [],
      organizationCounterparts: [],
      forecast: buildForecastPortfolio([], forecastCatalog),
      explorerRows: [],
      changeIntel: {
        freshnessState: null,
        primaryMessage: null,
        changesHref: `/changes?q=${encodeURIComponent(GODADDY_FOCAL_APPLICANT_LEGAL_NAME)}`,
      },
      hrefs: {
        contentionGodaddy: contentionPageHref({ view: "godaddy" }),
        competitiveLandscape: "/competitive-landscape",
        applicantProfile: applicantProfileHref(GODADDY_FOCAL_APPLICANT_LEGAL_NAME),
        organizationProfile: organizationProfileHref(GODADDY_ORG_KEY),
        forecastOverview: "/forecast",
        changes: `/changes?q=${encodeURIComponent(GODADDY_FOCAL_APPLICANT_LEGAL_NAME)}`,
      },
      identityEvidenceInspectable: false,
    };
  }

  const focalProfile = lookup as ApplicantIntelligenceProfile;

  // Confirmed Organization scope only when publication pin is compatible.
  let orgProfile: OrganizationIntelligenceProfile | null = null;
  let orgPinCompatible = false;
  if (organizationSnapshot && organizationPinCompatible(document, organizationSnapshot)) {
    orgPinCompatible = true;
    const orgLookup = buildOrganizationIntelligenceProfile(
      document,
      overlays,
      rspArtifact,
      organizationSnapshot,
      GODADDY_ORG_KEY,
    );
    if (
      orgLookup.found
      && orgLookup.applicants.some((a) => a.applicantLegalName === GODADDY_FOCAL_APPLICANT_LEGAL_NAME)
    ) {
      orgProfile = orgLookup;
    }
  }

  const useOrgScope = orgProfile != null;
  const includedLegalEntities: GodaddyPortfolioViewModel["scope"]["includedLegalEntities"] = useOrgScope
    ? orgProfile!.applicants.map((a) => ({
        legalName: a.applicantLegalName,
        role:
          a.applicantLegalName === GODADDY_FOCAL_APPLICANT_LEGAL_NAME
            ? ("focal" as const)
            : ("confirmed-related" as const),
        applicationCount: a.applicationCount,
        profileHref: a.profileHref,
      }))
    : [
        {
          legalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
          role: "focal" as const,
          applicationCount: focalProfile.applicationCount,
          profileHref: focalProfile.profileHref,
        },
      ];

  // Ensure focal appears first.
  includedLegalEntities.sort((a, b) => {
    if (a.role === "focal") return -1;
    if (b.role === "focal") return 1;
    return a.legalName.localeCompare(b.legalName);
  });

  const portfolio = dedupePortfolioByApplicationId(
    useOrgScope
      ? orgProfile!.portfolio.map((r) => toPortfolioAppRow(r, r.applicantLegalName))
      : focalProfile.portfolio.map((r) =>
          toPortfolioAppRow(r, GODADDY_FOCAL_APPLICANT_LEGAL_NAME),
        ),
  );

  const portfolioApplicantNames = new Set(portfolio.map((r) => r.applicantLegalName));
  const portfolioSets = setsForApplicantNames(document, portfolioApplicantNames);
  // Focal Applicant counterparts remain focal-grain even under org scope.
  const focalSets = setsForApplicant(document, GODADDY_FOCAL_APPLICANT_LEGAL_NAME);

  const originalStrings = new Set(
    portfolio.map((r) => normalizeForecastLabel(r.originalAppliedForString)).filter(Boolean),
  );
  const selectedStrings = new Set(
    portfolio.map((r) => normalizeForecastLabel(r.selectedCurrentString)).filter(Boolean),
  );

  const contentionOverlayAvailable = document.contentionOverlay.status === "available";
  const inInitialContention = portfolio.filter((r) => r.inInitialContention).length;
  const withdrawn = portfolio.filter(
    (r) =>
      isWithdrawnStatus(r.currentApplicationStatus) || r.scdContentionStatus === "n/a_withdrawn",
  ).length;

  const awardSupported = portfolio.some((r) => r.officialAwardOutcome === "awarded");
  const awardedCount = awardSupported
    ? portfolio.filter((r) => r.officialAwardOutcome === "awarded").length
    : null;

  const officialSetPopulation =
    input.officialContentionSetCount
    ?? (contentionOverlayAvailable ? document.contentionOverlay.officialContentionSetCount : null)
    ?? (useOrgScope ? organizationConcentration?.coverage.officialContentionSets ?? null : null);

  const composition: GodaddyPortfolioComposition = {
    applicationsFiled: portfolio.length,
    distinctOriginalStrings: originalStrings.size,
    distinctSelectedCurrentStrings: selectedStrings.size,
    confirmedRelatedApplicantEntities: Math.max(0, includedLegalEntities.length - 1),
    applicationsInOfficialInitialContention: inInitialContention,
    distinctOfficialContentionSetsTouched: portfolioSets.size,
    portfolioExposureShare:
      contentionOverlayAvailable && portfolio.length > 0
        ? roundShare(inInitialContention / portfolio.length)
        : null,
    roundFootprintShare:
      contentionOverlayAvailable
      && officialSetPopulation != null
      && officialSetPopulation > 0
        ? roundShare(portfolioSets.size / officialSetPopulation)
        : null,
    officialSetPopulation: contentionOverlayAvailable ? officialSetPopulation : null,
    contentionOverlayAvailable,
    withdrawnOrDeactivatedApplications: withdrawn,
    awardedApplications: awardedCount,
    awardOutcomesSupported: awardSupported,
  };

  const applicantCounterparts: GodaddyCounterpartRow[] = focalProfile.counterparts
    .slice()
    .sort(
      (a, b) =>
        b.sharedContentionSets - a.sharedContentionSets
        || a.applicantLegalName.localeCompare(b.applicantLegalName),
    )
    .slice(0, 12)
    .map((c) => {
      const counterpartSets = setsForApplicant(document, c.applicantLegalName);
      return {
        kind: "applicant" as const,
        name: c.applicantLegalName,
        sharedSetCount: c.sharedContentionSets,
        focalSetCount: focalSets.size,
        counterpartSetCount: counterpartSets.size,
        jaccard: jaccard(c.sharedContentionSets, focalSets.size, counterpartSets.size),
        profileHref: c.profileHref,
        drilldownHref: contentionPageHref({ q: c.applicantLegalName }),
      };
    });

  const focalSetCountForOrg =
    useOrgScope
      ? (organizationConcentration?.godaddyRelative?.distinctOfficialContentionSetsTouched
        ?? portfolioSets.size)
      : focalSets.size;

  const orgSetCountByKey = new Map(
    (organizationConcentration?.organizations ?? []).map(
      (o) => [o.organizationKey, o.distinctContentionSetsTouched] as const,
    ),
  );

  const organizationCounterparts: GodaddyCounterpartRow[] = !useOrgScope
    ? []
    : (
        organizationContentionPairs?.godaddy?.counterparts
          ?.slice()
          .sort(
            (a, b) =>
              b.sharedSetCount - a.sharedSetCount
              || a.organizationName.localeCompare(b.organizationName),
          )
          .slice(0, 12)
          .map((c) => {
            const known = orgSetCountByKey.get(c.organizationKey);
            const counterpartSetCount = known != null ? known : null;
            const drillSet = c.sharedSetIds?.[0];
            return {
              kind: "organization" as const,
              name: c.organizationName,
              sharedSetCount: c.sharedSetCount,
              focalSetCount: focalSetCountForOrg,
              counterpartSetCount,
              jaccard:
                counterpartSetCount == null
                  ? null
                  : jaccard(c.sharedSetCount, focalSetCountForOrg, counterpartSetCount),
              profileHref: organizationProfileHref(c.organizationKey),
              drilldownHref: drillSet
                ? contentionSetHref(drillSet)
                : organizationProfileHref(c.organizationKey),
            };
          })
        ?? organizationConcentration?.godaddyRelative?.counterparts
          ?.slice()
          .sort(
            (a, b) =>
              b.sharedSetCountWithGoDaddy - a.sharedSetCountWithGoDaddy
              || a.organizationName.localeCompare(b.organizationName),
          )
          .slice(0, 12)
          .map((c) => {
            const known = orgSetCountByKey.get(c.organizationKey);
            const counterpartSetCount = known != null ? known : null;
            return {
              kind: "organization" as const,
              name: c.organizationName,
              sharedSetCount: c.sharedSetCountWithGoDaddy,
              focalSetCount: focalSetCountForOrg,
              counterpartSetCount,
              jaccard:
                counterpartSetCount == null
                  ? null
                  : jaccard(
                      c.sharedSetCountWithGoDaddy,
                      focalSetCountForOrg,
                      counterpartSetCount,
                    ),
              profileHref: organizationProfileHref(c.organizationKey),
              drilldownHref: organizationProfileHref(c.organizationKey),
            };
          })
        ?? []
      );

  const { joins, bySelected } = buildForecastJoins(portfolio, forecastCatalog);
  const forecast = buildForecastPortfolio(joins, forecastCatalog);

  const setSize = new Map<string, number>();
  for (const app of document.applications) {
    if (!app.officialContention?.membershipPresent) continue;
    for (const id of app.officialContention.officialContentionSetIds) {
      if (!portfolioSets.has(id)) continue;
      setSize.set(id, (setSize.get(id) ?? 0) + 1);
    }
  }
  const largestContentionSets = [...setSize.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([setId, applicationCount]) => ({
      setId,
      applicationCount,
      href: contentionSetHref(setId),
    }));

  const explorerRows: GodaddyExplorerRow[] = portfolio.map((row) => {
    const label = normalizeForecastLabel(row.selectedCurrentString);
    const join = bySelected.get(label);
    return {
      applicationId: row.applicationId,
      selectedCurrentString: row.selectedCurrentString,
      originalAppliedForString: row.originalAppliedForString,
      replacementContext:
        row.selectionMode === "selected-replacement"
          ? `Selected replacement of ${row.originalAppliedForString}`
          : row.replacementStringLabel
            ? `Replacement published: ${row.replacementStringLabel}`
            : null,
      applicantLegalName: row.applicantLegalName,
      applicationStatus: row.currentApplicationStatus ?? row.applicationStatus,
      inInitialContention: row.inInitialContention,
      scdContentionStatus: row.scdContentionStatus,
      competitorCount: row.competitorCount,
      officialAwardOutcome: row.officialAwardOutcome,
      forecastStatus: join?.forecastStatus ?? "unmatched",
      estimatedDumMiddle: join?.estimatedDum?.middle ?? null,
      contentionSetHref: row.contentionSetHref,
      forecastHref: join?.forecastHref ?? null,
      exploreHref: row.exploreHref,
    };
  });

  const feed = input.changeFeed;
  const freshness =
    feed && "freshness" in feed && feed.freshness ? feed.freshness : null;

  const limitation = useOrgScope
    ? null
    : orgPinCompatible && !orgProfile
      ? "Confirmed Organization key godaddy-registry-services is not available for this publication. Figures below are the focal Applicant Registry Services, LLC only."
      : "Confirmed Organization resolution is unavailable or incompatible with this publication pin. Figures below are the focal Applicant Registry Services, LLC only — not a complete corporate portfolio census.";

  return {
    focalApplicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
    observedAt: document.checkedAt || document.publishedAt,
    applicationSnapshotId: document.snapshotId,
    scope: {
      mode: useOrgScope ? "focal-plus-confirmed-org" : "focal-applicant",
      limitation,
      includedLegalEntities,
      organizationAvailable: useOrgScope,
      organizationName: useOrgScope
        ? orgProfile!.canonicalName
        : focalProfile.confirmedOrganizationName,
      organizationProfileHref: useOrgScope
        ? orgProfile!.profileHref
        : focalProfile.organizationProfileHref,
      organizationSnapshotHash: useOrgScope
        ? (organizationSnapshot?.semanticContentSha256
          ?? organizationConcentration?.coverage.organizationSnapshotHash
          ?? null)
        : null,
    },
    composition,
    compositionSegments: compositionSegments(portfolio),
    largestContentionSets,
    applicantCounterparts,
    organizationCounterparts,
    forecast,
    explorerRows,
    changeIntel: {
      freshnessState: freshness?.state ?? null,
      primaryMessage: freshness?.primaryMessage ?? null,
      changesHref: focalProfile.changeSummary.changesHref,
    },
    hrefs: {
      contentionGodaddy: contentionPageHref({ view: "godaddy" }),
      competitiveLandscape: focalProfile.competitiveLandscapeHref,
      applicantProfile: focalProfile.profileHref,
      organizationProfile: useOrgScope
        ? orgProfile!.profileHref
        : focalProfile.organizationProfileHref,
      forecastOverview: "/forecast",
      changes: focalProfile.changeSummary.changesHref,
    },
    identityEvidenceInspectable: Boolean(focalProfile.identityEvidence),
  };
}

/** Test helper: portfolio DUM sums for estimated joins only. */
export function sumEstimatedPortfolioDum(
  joins: GodaddyForecastStringJoin[],
): { low: number; middle: number; high: number } {
  let low = 0;
  let middle = 0;
  let high = 0;
  for (const j of joins) {
    if (j.forecastStatus !== "estimated" || !j.estimatedDum) continue;
    low += j.estimatedDum.low;
    middle += j.estimatedDum.middle;
    high += j.estimatedDum.high;
  }
  return { low, middle, high };
}

export function computeJaccardOverlap(
  shared: number,
  a: number,
  b: number,
): number | null {
  return jaccard(shared, a, b);
}

export function isOrganizationPinCompatibleForTests(
  document: RegistryApplicationsDocumentV2,
  orgSnapshot: OrganizationResolutionSnapshot,
): boolean {
  return organizationPinCompatible(document, orgSnapshot);
}

// Silence unused import warning if resolveScdContentionEvidenceStatus needed by tests via re-export
export { resolveScdContentionEvidenceStatus };
