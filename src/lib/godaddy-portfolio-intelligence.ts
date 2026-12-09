/**
 * VI-04 GoDaddy Portfolio Intelligence — deterministic compact view model.
 * Reuses applicant / org / contention / forecast engines; no new acquisition.
 */

import {
  buildApplicantIntelligenceProfile,
  type ApplicantIntelligenceProfile,
  type ApplicantPortfolioRow,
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
import { organizationProfileHref } from "@/lib/organization-intelligence";
import type { ChangeIntelFeedState, ChangeIntelPresentationFeedState } from "@/change-intel/types";

export const GODADDY_PORTFOLIO_ROUTE = "/godaddy";
export const GODADDY_ORG_KEY = "godaddy-registry-services";

export type GodaddyPortfolioComposition = {
  applicationsFiled: number;
  distinctOriginalStrings: number;
  distinctSelectedCurrentStrings: number;
  confirmedRelatedApplicantEntities: number;
  applicationsInOfficialInitialContention: number;
  distinctOfficialContentionSetsTouched: number;
  portfolioExposureShare: number | null;
  roundFootprintShare: number | null;
  officialSetPopulation: number | null;
  withdrawnOrDeactivatedApplications: number;
  awardedApplications: number;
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
  counterpartSetCount: number;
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
  | "incompatible";

export type GodaddyForecastStringJoin = {
  selectedCurrentString: string;
  forecastStatus: GodaddyForecastJoinStatus;
  estimatedDum: { low: number; middle: number; high: number } | null;
  contestedAtForecast: boolean | null;
  forecastHref: string | null;
  statusNote: string;
};

export type GodaddyForecastPortfolioModel = {
  status: "available" | "unavailable";
  reason: string | null;
  snapshotDate: string | null;
  measuredDemandSourceId: string | null;
  includedDistinctStrings: number;
  estimatedStringCount: number;
  unestimatedStringCount: number;
  totals: { low: number; middle: number; high: number } | null;
  contestedMiddleShare: number | null;
  uncontestedMiddleShare: number | null;
  unknownContentionMiddleShare: number | null;
  topContributors: Array<{
    stringLabel: string;
    middle: number;
    shareOfMiddle: number;
    forecastHref: string | null;
  }>;
  /** Omitted from page serialization; retained for tests via build helpers. */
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

function setsForApplicant(
  document: RegistryApplicationsDocumentV2,
  applicantLegalName: string,
): Set<string> {
  const sets = new Set<string>();
  for (const app of document.applications) {
    if (app.applicant !== applicantLegalName) continue;
    const oc = app.officialContention;
    if (oc?.membershipPresent) {
      for (const id of oc.officialContentionSetIds) sets.add(id);
    }
  }
  return sets;
}

function jaccard(shared: number, a: number, b: number): number | null {
  const union = a + b - shared;
  if (union <= 0) return null;
  return roundShare(shared / union);
}

function mapForecastStatus(status: ForecastAdjustedV2RowStatus): GodaddyForecastJoinStatus {
  return status;
}

function buildForecastJoins(
  portfolio: ApplicantPortfolioRow[],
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

  for (const row of portfolio) {
    const label = normalizeForecastLabel(row.selectedCurrentString);
    if (!label || bySelected.has(label)) continue;

    if (!catalog) {
      bySelected.set(label, {
        selectedCurrentString: label,
        forecastStatus: "incompatible",
        estimatedDum: null,
        contestedAtForecast: null,
        forecastHref: null,
        statusNote: "Forecast catalog unavailable for this session.",
      });
      continue;
    }

    const hit = catalogByLabel.get(label);
    if (!hit) {
      bySelected.set(label, {
        selectedCurrentString: label,
        forecastStatus: "unmatched",
        estimatedDum: null,
        contestedAtForecast: null,
        forecastHref: null,
        statusNote: "No matching Adjusted V2 catalog string for this selected/current label.",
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
      forecastStatus: mapForecastStatus(hit.status),
      estimatedDum: estimated,
      contestedAtForecast: hit.contested,
      forecastHref: forecastDetailHref(label),
      statusNote: hit.statusNote,
    });
  }

  return { joins: [...bySelected.values()], bySelected };
}

function buildForecastPortfolio(
  joins: GodaddyForecastStringJoin[],
  catalog: ForecastAdjustedV2CatalogView | null,
): GodaddyForecastPortfolioModel {
  const disclaimer =
    "Conditional experimental four-year registration scenarios for included strings, assuming all are awarded and launched under existing planning assumptions. Not a validated portfolio forecast, award-adjusted estimate, revenue, ROI, or statistical confidence interval. Overlapping demand and cross-string cannibalization are not modeled.";

  if (!catalog) {
    return {
      status: "unavailable",
      reason: "Adjusted V2 Forecast catalog is unavailable or not activated for this session.",
      snapshotDate: null,
      measuredDemandSourceId: null,
      includedDistinctStrings: joins.length,
      estimatedStringCount: 0,
      unestimatedStringCount: joins.length,
      totals: null,
      contestedMiddleShare: null,
      uncontestedMiddleShare: null,
      unknownContentionMiddleShare: null,
      topContributors: [],
      disclaimer,
    };
  }

  const estimated = joins.filter((j) => j.forecastStatus === "estimated" && j.estimatedDum);
  let low = 0;
  let middle = 0;
  let high = 0;
  let contestedMiddle = 0;
  let uncontestedMiddle = 0;
  let unknownMiddle = 0;

  for (const j of estimated) {
    const dum = j.estimatedDum!;
    low += dum.low;
    middle += dum.middle;
    high += dum.high;
    if (j.contestedAtForecast === true) contestedMiddle += dum.middle;
    else if (j.contestedAtForecast === false) uncontestedMiddle += dum.middle;
    else unknownMiddle += dum.middle;
  }

  const topContributors = estimated
    .slice()
    .sort(
      (a, b) =>
        (b.estimatedDum?.middle ?? 0) - (a.estimatedDum?.middle ?? 0) ||
        a.selectedCurrentString.localeCompare(b.selectedCurrentString),
    )
    .slice(0, 5)
    .map((j) => ({
      stringLabel: j.selectedCurrentString,
      middle: j.estimatedDum!.middle,
      shareOfMiddle: middle > 0 ? roundShare(j.estimatedDum!.middle / middle) : 0,
      forecastHref: j.forecastHref ?? forecastDetailHref(j.selectedCurrentString),
    }));

  return {
    status: "available",
    reason: null,
    snapshotDate: catalog.snapshotDate,
    measuredDemandSourceId: catalog.measuredDemandSourceId,
    includedDistinctStrings: joins.length,
    estimatedStringCount: estimated.length,
    unestimatedStringCount: joins.length - estimated.length,
    totals: { low, middle, high },
    contestedMiddleShare: middle > 0 ? roundShare(contestedMiddle / middle) : null,
    uncontestedMiddleShare: middle > 0 ? roundShare(uncontestedMiddle / middle) : null,
    unknownContentionMiddleShare: middle > 0 ? roundShare(unknownMiddle / middle) : null,
    topContributors,
    disclaimer,
  };
}

function compositionSegments(portfolio: ApplicantPortfolioRow[]): GodaddyCompositionSegment[] {
  let contested = 0;
  let uncontested = 0;
  let withdrawn = 0;
  let other = 0;
  for (const row of portfolio) {
    const status = (row.currentApplicationStatus ?? row.applicationStatus ?? "").toLowerCase();
    if (status.includes("withdraw") || status.includes("deactivat")) {
      withdrawn += 1;
    } else if (row.inInitialContention || row.scdContentionStatus === "contested") {
      contested += 1;
    } else if (
      row.scdContentionStatus === "uncontested_in_scd_capture" ||
      (!row.inInitialContention && row.scdContentionStatus !== "unavailable")
    ) {
      uncontested += 1;
    } else {
      other += 1;
    }
  }
  const total = Math.max(1, portfolio.length);
  const raw = [
    { id: "contested", label: "In official initial contention / contested evidence", count: contested },
    { id: "uncontested", label: "Uncontested at snapshot (not an award)", count: uncontested },
    { id: "withdrawn", label: "Withdrawn or deactivated", count: withdrawn },
    { id: "other", label: "Other / unresolved status", count: other },
  ];
  return raw
    .filter((r) => r.count > 0)
    .map((r) => ({ ...r, share: roundShare(r.count / total) }));
}

/**
 * Build the compact GoDaddy Portfolio Intelligence view model.
 */
export function buildGodaddyPortfolioViewModel(input: {
  document: RegistryApplicationsDocumentV2;
  overlays: ParticipantOverlays;
  rspArtifact: EvaluatedMainRspArtifact;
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
    // Fail soft with empty portfolio shell — page still renders limitation.
    const emptyComposition: GodaddyPortfolioComposition = {
      applicationsFiled: 0,
      distinctOriginalStrings: 0,
      distinctSelectedCurrentStrings: 0,
      confirmedRelatedApplicantEntities: 0,
      applicationsInOfficialInitialContention: 0,
      distinctOfficialContentionSetsTouched: 0,
      portfolioExposureShare: null,
      roundFootprintShare: null,
      officialSetPopulation: null,
      withdrawnOrDeactivatedApplications: 0,
      awardedApplications: 0,
      awardOutcomesSupported: false,
    };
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
      composition: emptyComposition,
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
        applicantProfile: `/applicant?name=${encodeURIComponent(GODADDY_FOCAL_APPLICANT_LEGAL_NAME)}`,
        organizationProfile: organizationProfileHref(GODADDY_ORG_KEY),
        forecastOverview: "/forecast",
        changes: `/changes?q=${encodeURIComponent(GODADDY_FOCAL_APPLICANT_LEGAL_NAME)}`,
      },
      identityEvidenceInspectable: false,
    };
  }

  const profile = lookup as ApplicantIntelligenceProfile;
  const portfolio = profile.portfolio;
  const focalSets = setsForApplicant(document, GODADDY_FOCAL_APPLICANT_LEGAL_NAME);

  const originalStrings = new Set(
    portfolio.map((r) => normalizeForecastLabel(r.originalAppliedForString)).filter(Boolean),
  );
  const selectedStrings = new Set(
    portfolio.map((r) => normalizeForecastLabel(r.selectedCurrentString)).filter(Boolean),
  );
  const inContention = portfolio.filter((r) => r.inInitialContention).length;
  const withdrawn = portfolio.filter((r) => {
    const s = (r.currentApplicationStatus ?? r.applicationStatus ?? "").toLowerCase();
    return s.includes("withdraw") || s.includes("deactivat");
  }).length;
  const awarded = portfolio.filter((r) => r.officialAwardOutcome === "awarded").length;

  const officialSetPopulation =
    input.officialContentionSetCount
    ?? (document.contentionOverlay.status === "available"
      ? document.contentionOverlay.officialContentionSetCount
      : null)
    ?? organizationConcentration?.coverage.officialContentionSets
    ?? null;

  const orgAvailable =
    Boolean(profile.organizationContext)
    && organizationConcentration?.godaddyRelative != null;

  const includedLegalEntities: GodaddyPortfolioViewModel["scope"]["includedLegalEntities"] = [
    {
      legalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
      role: "focal",
      applicationCount: profile.applicationCount,
      profileHref: profile.profileHref,
    },
  ];
  if (profile.organizationContext) {
    for (const sib of profile.organizationContext.siblingApplicants) {
      if (sib.applicantLegalName === GODADDY_FOCAL_APPLICANT_LEGAL_NAME) continue;
      includedLegalEntities.push({
        legalName: sib.applicantLegalName,
        role: "confirmed-related",
        applicationCount: sib.applicationCount,
        profileHref: sib.profileHref,
      });
    }
  }

  const composition: GodaddyPortfolioComposition = {
    applicationsFiled: profile.applicationCount,
    distinctOriginalStrings: originalStrings.size,
    distinctSelectedCurrentStrings: selectedStrings.size,
    confirmedRelatedApplicantEntities: Math.max(0, includedLegalEntities.length - 1),
    applicationsInOfficialInitialContention: inContention,
    distinctOfficialContentionSetsTouched: focalSets.size,
    portfolioExposureShare:
      profile.applicationCount > 0 ? roundShare(inContention / profile.applicationCount) : null,
    roundFootprintShare:
      officialSetPopulation != null && officialSetPopulation > 0
        ? roundShare(focalSets.size / officialSetPopulation)
        : null,
    officialSetPopulation,
    withdrawnOrDeactivatedApplications: withdrawn,
    awardedApplications: awarded,
    awardOutcomesSupported: awarded > 0,
  };

  const applicantCounterparts: GodaddyCounterpartRow[] = profile.counterparts
    .slice()
    .sort(
      (a, b) =>
        b.sharedContentionSets - a.sharedContentionSets ||
        a.applicantLegalName.localeCompare(b.applicantLegalName),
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
        drilldownHref: contentionPageHref({ view: "godaddy", q: c.applicantLegalName }),
      };
    });

  const focalSetCountForOrg =
    organizationConcentration?.godaddyRelative?.distinctOfficialContentionSetsTouched
    ?? focalSets.size;

  const orgSetCountByKey = new Map(
    (organizationConcentration?.organizations ?? []).map(
      (o) => [o.organizationKey, o.distinctContentionSetsTouched] as const,
    ),
  );

  const organizationCounterparts: GodaddyCounterpartRow[] = (
    organizationContentionPairs?.godaddy?.counterparts
      ?.slice()
      .sort(
        (a, b) =>
          b.sharedSetCount - a.sharedSetCount ||
          a.organizationName.localeCompare(b.organizationName),
      )
      .slice(0, 12)
      .map((c) => {
        const counterpartSetCount =
          orgSetCountByKey.get(c.organizationKey) ?? c.sharedSetCount;
        return {
          kind: "organization" as const,
          name: c.organizationName,
          sharedSetCount: c.sharedSetCount,
          focalSetCount: focalSetCountForOrg,
          counterpartSetCount,
          jaccard: jaccard(c.sharedSetCount, focalSetCountForOrg, counterpartSetCount),
          profileHref: organizationProfileHref(c.organizationKey),
          drilldownHref: contentionPageHref({ view: "godaddy" }),
        };
      })
    ?? organizationConcentration?.godaddyRelative?.counterparts
      ?.slice()
      .sort(
        (a, b) =>
          b.sharedSetCountWithGoDaddy - a.sharedSetCountWithGoDaddy ||
          a.organizationName.localeCompare(b.organizationName),
      )
      .slice(0, 12)
      .map((c) => {
        const counterpartSetCount =
          orgSetCountByKey.get(c.organizationKey) ?? c.sharedSetCountWithGoDaddy;
        return {
          kind: "organization" as const,
          name: c.organizationName,
          sharedSetCount: c.sharedSetCountWithGoDaddy,
          focalSetCount: focalSetCountForOrg,
          counterpartSetCount,
          jaccard: jaccard(
            c.sharedSetCountWithGoDaddy,
            focalSetCountForOrg,
            counterpartSetCount,
          ),
          profileHref: organizationProfileHref(c.organizationKey),
          drilldownHref: contentionPageHref({ view: "godaddy" }),
        };
      })
    ?? []
  );

  const { joins, bySelected } = buildForecastJoins(portfolio, forecastCatalog);
  const forecast = buildForecastPortfolio(joins, forecastCatalog);

  const largestContentionSets = profile.contentionSets
    .slice()
    .sort(
      (a, b) =>
        b.applicationCount - a.applicationCount || a.setId.localeCompare(b.setId),
    )
    .slice(0, 8)
    .map((s) => ({
      setId: s.setId,
      applicationCount: s.applicationCount,
      href: s.contentionSetHref || contentionSetHref(s.setId),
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
      applicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
      applicationStatus: row.currentApplicationStatus ?? row.applicationStatus,
      inInitialContention: row.inInitialContention,
      scdContentionStatus: row.scdContentionStatus,
      competitorCount: row.competitors.length,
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

  return {
    focalApplicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
    observedAt: document.checkedAt || document.publishedAt,
    applicationSnapshotId: document.snapshotId,
    scope: {
      mode: orgAvailable ? "focal-plus-confirmed-org" : "focal-applicant",
      limitation: orgAvailable
        ? null
        : "Confirmed Organization resolution is unavailable or incompatible with this publication pin. Figures below are the focal Applicant Registry Services, LLC only — not a complete corporate portfolio census.",
      includedLegalEntities,
      organizationAvailable: orgAvailable,
      organizationName: profile.confirmedOrganizationName,
      organizationProfileHref: profile.organizationProfileHref,
      organizationSnapshotHash:
        organizationConcentration?.coverage.organizationSnapshotHash ?? null,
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
      changesHref: profile.changeSummary.changesHref,
    },
    hrefs: {
      contentionGodaddy: contentionPageHref({ view: "godaddy" }),
      competitiveLandscape: profile.competitiveLandscapeHref,
      applicantProfile: profile.profileHref,
      organizationProfile: profile.organizationProfileHref,
      forecastOverview: "/forecast",
      changes: profile.changeSummary.changesHref,
    },
    identityEvidenceInspectable: Boolean(profile.identityEvidence),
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
