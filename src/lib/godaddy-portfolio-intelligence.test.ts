import { describe, expect, it } from "vitest";
import {
  buildForecastJoins,
  buildForecastPortfolio,
  buildGodaddyPortfolioViewModel,
  computeJaccardOverlap,
  GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
  GODADDY_ORG_KEY,
  sumEstimatedPortfolioDum,
  type GodaddyForecastStringJoin,
  type GodaddyPortfolioAppRow,
} from "@/lib/godaddy-portfolio-intelligence";
import { loadEvaluatedMainRspArtifact } from "@/lib/icann-evaluated-rsp";
import type { ParticipantOverlays } from "@/lib/participant-intelligence";
import type { RegistryApplicationsDocumentV2, BrowserApplicationV2 } from "@/lib/registry-applications-document-v2";
import type { OrganizationResolutionSnapshot } from "@/organization-resolution-2026/types";
import {
  FORECAST_ADJUSTED_V2_KIND,
  FORECAST_ADJUSTED_V2_SCHEMA_VERSION,
  FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS,
  FORECAST_ADJUSTED_V2_SHELF_SOURCE,
  FORECAST_ADJUSTED_V2_TITLE,
  type ForecastAdjustedV2CatalogView,
  type ForecastAdjustedV2Row,
} from "@/lib/forecast-adjusted-demand-v2";
import { CONTENTION_MEMBERSHIP_SCHEMA_VERSION } from "@/reveal-day-2026/contention-membership-types";
import { PUBLICATION_SCHEMA_VERSION_V20 } from "@/reveal-day-2026/publication-v2-types";
import { REGISTRY_BROWSER_APPLICATION_PAYLOAD_VERSION_V20 } from "@/lib/registry-applications-document-v2";

const FOCAL = GODADDY_FOCAL_APPLICANT_LEGAL_NAME;
const SIBLING = "GoDaddy Registry Affiliate Test, LLC";
const PIN = "p".repeat(64);

function emptyLabels() {
  return {
    gacEarlyWarning: false,
    gacAdvice: false,
    highRiskString: false,
    objection: false,
    safeguard: false,
    inContentionExportLabel: false,
    clarifyingQuestions: false,
    changeRequest: false,
    openCommentPeriod: false,
    comments: false,
    rvc: false,
    applicantSupport: false,
    variantOnlyExistingTld: false,
    variantIncluded: false,
    cocExemption: false,
    reservedName: false,
    cpe: false,
    singularPlural: false,
  };
}

function mkApp(partial: Partial<BrowserApplicationV2> & Pick<BrowserApplicationV2, "applicationId" | "applicant">): BrowserApplicationV2 {
  return {
    country: "US",
    region: "NA",
    applicationStatus: "Active",
    processingStage: "String Evaluation Processing",
    applicationType: "New gTLD",
    designations: {
      idn: false,
      brand: false,
      community: false,
      geoSelfDesignated: false,
      geoStringReviewConfirmed: false,
    },
    labels: emptyLabels(),
    appliedString: {
      sourceRowId: partial.applicationId,
      label: partial.applicationId.toLowerCase(),
    },
    officialContention: {
      membershipPresent: false,
      officialContentionSetIds: [],
      terminology: "official-initial-contention",
    },
    ...partial,
  };
}

function syntheticDocument(
  apps: BrowserApplicationV2[],
  opts?: {
    snapshotId?: string;
    pin?: string;
    contentionStatus?: "available" | "unavailable";
    officialSetCount?: number;
  },
): RegistryApplicationsDocumentV2 {
  const pin = opts?.pin ?? PIN;
  const contentionStatus = opts?.contentionStatus ?? "available";
  return {
    payloadVersion: REGISTRY_BROWSER_APPLICATION_PAYLOAD_VERSION_V20,
    payloadMode: "promoted-2026",
    snapshotId: opts?.snapshotId ?? "snap-aps-2026-applications-string-confirmation-v1",
    snapshotContentHash: pin,
    publicationSchemaVersion: PUBLICATION_SCHEMA_VERSION_V20,
    publishedAt: "2026-11-19T00:00:00.000Z",
    retrievedAt: "2026-11-19T00:00:00.000Z",
    checkedAt: "2026-11-19T00:00:00.000Z",
    parserVersion: "test",
    normalizerVersion: "test",
    source: { name: "test", url: "https://example.test", evidenceClass: "authoritative" },
    limitations: [],
    disclosureKeys: [],
    officialAggregates: {
      officialApplicationCount: apps.length,
      officialApplicantCount: new Set(apps.map((a) => a.applicant)).size,
      provenance: {
        sourceName: "test",
        sourceUrl: "https://example.test",
        retrievedAt: "2026-11-19T00:00:00.000Z",
        contentSha256: "b".repeat(64),
      },
    },
    applicationRecordCoverage: {
      observed: apps.length,
      official: apps.length,
      completeness: "complete",
      knownExcludedRecords: [],
    },
    officialApplications: apps.length,
    observedApplicationRecords: apps.length,
    officialApplicants: new Set(apps.map((a) => a.applicant)).size,
    knownExcludedRecords: [],
    bundleManifest: {
      officialAggregatesContentSha256: "b".repeat(64),
      coverageDescriptorSha256: "e".repeat(64),
      applicationGraphContentSha256: pin,
    },
    rawSha256: "f".repeat(64),
    applications: apps,
    contentionOverlay: {
      status: contentionStatus,
      schemaVersion: CONTENTION_MEMBERSHIP_SCHEMA_VERSION,
      snapshotId:
        contentionStatus === "available"
          ? "snap-aps-2026-contention-string-confirmation-v1"
          : null,
      sidecarContentSha256: contentionStatus === "available" ? "c".repeat(64) : null,
      rawSha256: contentionStatus === "available" ? "d".repeat(64) : null,
      applicationPublicationPinHash: contentionStatus === "available" ? pin : null,
      officialContentionSetCount:
        contentionStatus === "available" ? (opts?.officialSetCount ?? 10) : null,
      joinedMemberCount:
        contentionStatus === "available"
          ? apps.filter((a) => a.officialContention?.membershipPresent).length
          : null,
      reason: contentionStatus === "unavailable" ? "missing" : undefined,
    },
  };
}

function multiApplicantOrgSnapshot(pin: string = PIN): OrganizationResolutionSnapshot {
  return {
    schemaVersion: "organization-resolution-2026/1.0.0",
    snapshotId: "synthetic-godaddy-multi",
    generatedAt: "2026-11-19T00:00:00Z",
    semanticContentSha256: "o".repeat(64),
    applicationPublicationPin: {
      applicationGraphContentSha256: pin,
      snapshotId: "snap-aps-2026-applications-string-confirmation-v1",
    },
    organizations: [
      {
        organizationId: "organization:resolved-2026:godaddy-registry-services",
        organizationKey: GODADDY_ORG_KEY,
        canonicalName: "GoDaddy (Registry Services, LLC)",
        status: "CONFIRMED",
        applicantLegalNames: [FOCAL, SIBLING],
      },
    ],
    applicantIdentityMappings: [
      {
        applicantLegalName: FOCAL,
        resolutionState: "CONFIRMED",
        organizationId: "organization:resolved-2026:godaddy-registry-services",
      },
      {
        applicantLegalName: SIBLING,
        resolutionState: "CONFIRMED",
        organizationId: "organization:resolved-2026:godaddy-registry-services",
      },
    ],
  } as unknown as OrganizationResolutionSnapshot;
}

function overlaysForMulti(): ParticipantOverlays {
  return {
    organizations: [
      {
        applicantLegalName: FOCAL,
        resolutionStatus: "CONFIRMED",
        confirmedOrganizationId: "organization:resolved-2026:godaddy-registry-services",
        confirmedOrganizationName: "GoDaddy (Registry Services, LLC)",
        confirmedOrganizationKey: GODADDY_ORG_KEY,
        identityEvidence: null,
      },
      {
        applicantLegalName: SIBLING,
        resolutionStatus: "CONFIRMED",
        confirmedOrganizationId: "organization:resolved-2026:godaddy-registry-services",
        confirmedOrganizationName: "GoDaddy (Registry Services, LLC)",
        confirmedOrganizationKey: GODADDY_ORG_KEY,
        identityEvidence: null,
      },
    ],
    returning: [],
  } as ParticipantOverlays;
}

function forecastRow(
  partial: Partial<ForecastAdjustedV2Row> & Pick<ForecastAdjustedV2Row, "stringLabel" | "status">,
): ForecastAdjustedV2Row {
  return {
    extension: `.${partial.stringLabel}`,
    measuredDomainCount: 1000,
    statusNote: "test",
    confirmedClosedBrand: false,
    contested: false,
    compoundWordCandidate: false,
    purityProfileId: "general_unreviewed",
    purityProfileLabel: "General unreviewed",
    purityRates: { low: 0.5, middle: 0.7, high: 0.9 },
    purityClassification: "planning_assumption",
    morphologicalRisk: false,
    morphologicalRiskReason: null,
    adjustedDemand: { low: 500, middle: 700, high: 900 },
    estimatedDum:
      partial.status === "estimated"
        ? { low: 100, middle: 200, high: 300 }
        : null,
    historicBenchmark: null,
    legacyModern: null,
    calculationExplanation: "test",
    applicantCount: 1,
    applicantLegalNames: [FOCAL],
    applicantHrefs: [],
    applicationIds: ["NA-FOCAL-1"],
    ...partial,
  };
}

function forecastCatalog(rows: ForecastAdjustedV2Row[]): ForecastAdjustedV2CatalogView {
  return {
    kind: FORECAST_ADJUSTED_V2_KIND,
    schemaVersion: FORECAST_ADJUSTED_V2_SCHEMA_VERSION,
    title: FORECAST_ADJUSTED_V2_TITLE,
    heading: "test",
    disclaimer: "test",
    methodologySummary: "test",
    limitations: [],
    shelfMultipliers: { ...FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS },
    shelfSource: { ...FORECAST_ADJUSTED_V2_SHELF_SOURCE },
    purityDocumentKind: "test",
    purityDisclaimer: "test",
    snapshotDate: "2026-12-07",
    referencePanelTlds: [],
    measuredDemandSourceId: "m".repeat(64),
    applicationCoverageSelectedCurrent: rows.length,
    summary: {
      estimatedStringCount: rows.filter((r) => r.status === "estimated").length,
      morphologicalRiskCount: 0,
      brandExcludedCount: 0,
      demandUnavailableCount: 0,
      conversionNotRecommendedCount: 0,
    },
    labelSet: rows.map((r) => r.stringLabel),
    strings: rows,
  };
}

function basePortfolioApp(partial: Partial<GodaddyPortfolioAppRow> & Pick<GodaddyPortfolioAppRow, "applicationId" | "selectedCurrentString">): GodaddyPortfolioAppRow {
  return {
    applicantLegalName: FOCAL,
    originalAppliedForString: partial.selectedCurrentString,
    selectedReplacementApplicationId: null,
    replacementStringLabel: null,
    selectionMode: "original-only",
    selectionUnresolvedReason: null,
    currentApplicationStatus: "Active",
    applicationStatus: "Active",
    inInitialContention: false,
    officialContentionSetIds: [],
    scdContentionStatus: "uncontested_in_scd_capture",
    competitorCount: 0,
    officialAwardOutcome: "not_established",
    contentionSetHref: null,
    exploreHref: `/explore?q=${partial.applicationId}`,
    ...partial,
  };
}

describe("godaddy-portfolio-intelligence math", () => {
  it("computes Jaccard overlap with a positive union and nulls empty union", () => {
    expect(computeJaccardOverlap(5, 10, 10)).toBe(0.3333);
    expect(computeJaccardOverlap(0, 0, 0)).toBeNull();
  });

  it("sums estimated DUM only", () => {
    const joins: GodaddyForecastStringJoin[] = [
      {
        selectedCurrentString: "hub",
        forecastStatus: "estimated",
        estimatedDum: { low: 100, middle: 200, high: 300 },
        currentContentionEvidence: "contested",
        forecastSnapshotContested: true,
        forecastHref: "/forecast/hub",
        statusNote: "ok",
        matchedApplicationIds: ["1"],
      },
      {
        selectedCurrentString: "gone",
        forecastStatus: "ineligible_withdrawn",
        estimatedDum: null,
        currentContentionEvidence: "withdrawn",
        forecastSnapshotContested: null,
        forecastHref: null,
        statusNote: "withdrawn",
        matchedApplicationIds: ["2"],
      },
      {
        selectedCurrentString: "missing",
        forecastStatus: "unmatched",
        estimatedDum: null,
        currentContentionEvidence: "unknown",
        forecastSnapshotContested: null,
        forecastHref: null,
        statusNote: "unmatched",
        matchedApplicationIds: ["3"],
      },
    ];
    expect(sumEstimatedPortfolioDum(joins)).toEqual({ low: 100, middle: 200, high: 300 });
  });
});

describe("forecast eligibility and compatibility", () => {
  it("excludes withdrawn and unresolved; treats missing as unknown; rejects incompatible application ids", () => {
    const portfolio = [
      basePortfolioApp({ applicationId: "NA-FOCAL-1", selectedCurrentString: "hub" }),
      basePortfolioApp({
        applicationId: "NA-WD",
        selectedCurrentString: "withdrawn-string",
        currentApplicationStatus: "Withdrawn",
        scdContentionStatus: "n/a_withdrawn",
      }),
      basePortfolioApp({
        applicationId: "NA-UR",
        selectedCurrentString: "unresolved-string",
        selectionMode: "unresolved",
        scdContentionStatus: "unresolved",
      }),
      basePortfolioApp({ applicationId: "NA-OTHER", selectedCurrentString: "otherlabel" }),
    ];
    const catalog = forecastCatalog([
      forecastRow({
        stringLabel: "hub",
        status: "estimated",
        applicationIds: ["NA-FOCAL-1"],
        estimatedDum: { low: 10, middle: 20, high: 30 },
      }),
      forecastRow({
        stringLabel: "withdrawn-string",
        status: "estimated",
        applicationIds: ["NA-WD"],
        estimatedDum: { low: 9, middle: 9, high: 9 },
      }),
      forecastRow({
        stringLabel: "otherlabel",
        status: "estimated",
        applicationIds: ["SOMEONE-ELSE"],
        estimatedDum: { low: 1, middle: 2, high: 3 },
      }),
      forecastRow({
        stringLabel: "zeroed",
        status: "estimated",
        applicationIds: ["NA-FOCAL-1"],
        estimatedDum: { low: 0, middle: 0, high: 0 },
      }),
    ]);

    const { joins } = buildForecastJoins(portfolio, catalog);
    const by = Object.fromEntries(joins.map((j) => [j.selectedCurrentString, j]));
    expect(by["hub"]?.forecastStatus).toBe("estimated");
    expect(by["withdrawn-string"]?.forecastStatus).toBe("ineligible_withdrawn");
    expect(by["unresolved-string"]?.forecastStatus).toBe("ineligible_unresolved");
    expect(by["otherlabel"]?.forecastStatus).toBe("incompatible");

    const built = buildForecastPortfolio(joins, catalog);
    expect(built.status).toBe("available");
    expect(built.totals).toEqual({ low: 10, middle: 20, high: 30 });
    expect(built.ineligibleStringCount).toBe(2);
  });

  it("reports unavailable when no eligible estimates exist (not authoritative zero)", () => {
    const portfolio = [
      basePortfolioApp({ applicationId: "NA-1", selectedCurrentString: "alpha" }),
    ];
    const catalog = forecastCatalog([
      forecastRow({
        stringLabel: "alpha",
        status: "demand_unavailable",
        applicationIds: ["NA-1"],
        estimatedDum: null,
      }),
    ]);
    const { joins } = buildForecastJoins(portfolio, catalog);
    const built = buildForecastPortfolio(joins, catalog);
    expect(built.status).toBe("unavailable");
    expect(built.totals).toBeNull();
    expect(built.estimatedStringCount).toBe(0);
  });

  it("retains valid estimated zero values", () => {
    const portfolio = [
      basePortfolioApp({ applicationId: "NA-1", selectedCurrentString: "zero" }),
    ];
    const catalog = forecastCatalog([
      forecastRow({
        stringLabel: "zero",
        status: "estimated",
        applicationIds: ["NA-1"],
        estimatedDum: { low: 0, middle: 0, high: 0 },
      }),
    ]);
    const { joins } = buildForecastJoins(portfolio, catalog);
    const built = buildForecastPortfolio(joins, catalog);
    expect(built.status).toBe("available");
    expect(built.totals).toEqual({ low: 0, middle: 0, high: 0 });
  });

  it("uses current SCD contention for shares and exposes forecast-snapshot share separately", () => {
    const portfolio = [
      basePortfolioApp({
        applicationId: "NA-1",
        selectedCurrentString: "a",
        scdContentionStatus: "contested",
      }),
      basePortfolioApp({
        applicationId: "NA-2",
        selectedCurrentString: "b",
        scdContentionStatus: "uncontested_in_scd_capture",
      }),
    ];
    const catalog = forecastCatalog([
      forecastRow({
        stringLabel: "a",
        status: "estimated",
        contested: false,
        applicationIds: ["NA-1"],
        estimatedDum: { low: 100, middle: 100, high: 100 },
      }),
      forecastRow({
        stringLabel: "b",
        status: "estimated",
        contested: true,
        applicationIds: ["NA-2"],
        estimatedDum: { low: 100, middle: 100, high: 100 },
      }),
    ]);
    const { joins } = buildForecastJoins(portfolio, catalog);
    const built = buildForecastPortfolio(joins, catalog);
    expect(built.contestedMiddleShare).toBe(0.5);
    expect(built.uncontestedMiddleShare).toBe(0.5);
    expect(built.contentionEvidenceBasis).toBe("current-scd");
    expect(built.forecastSnapshotContestedMiddleShare).toBe(0.5);
  });

  it("matches independently specified fixture totals after eligibility", () => {
    const portfolio = [
      basePortfolioApp({ applicationId: "A1", selectedCurrentString: "one" }),
      basePortfolioApp({ applicationId: "A2", selectedCurrentString: "two" }),
      basePortfolioApp({
        applicationId: "A3",
        selectedCurrentString: "one",
      }), // duplicate selected string — counted once
    ];
    const catalog = forecastCatalog([
      forecastRow({
        stringLabel: "one",
        status: "estimated",
        applicationIds: ["A1", "A3"],
        estimatedDum: { low: 40, middle: 50, high: 60 },
      }),
      forecastRow({
        stringLabel: "two",
        status: "estimated",
        applicationIds: ["A2"],
        estimatedDum: { low: 10, middle: 20, high: 30 },
      }),
    ]);
    const { joins } = buildForecastJoins(portfolio, catalog);
    expect(joins).toHaveLength(2);
    const built = buildForecastPortfolio(joins, catalog);
    expect(built.totals).toEqual({ low: 50, middle: 70, high: 90 });
    expect(sumEstimatedPortfolioDum(joins)).toEqual(built.totals);
  });
});

describe("portfolio scope consistency", () => {
  it("uses confirmed Organization population when pin-compatible with two related Applicants", () => {
    const apps = [
      mkApp({
        applicationId: "NA-FOCAL-1",
        applicant: FOCAL,
        appliedString: { sourceRowId: "NA-FOCAL-1", label: "alpha" },
        officialContention: {
          membershipPresent: true,
          officialContentionSetIds: ["set-1"],
          terminology: "official-initial-contention",
        },
      }),
      mkApp({
        applicationId: "NA-FOCAL-2",
        applicant: FOCAL,
        appliedString: { sourceRowId: "NA-FOCAL-2", label: "beta" },
        officialContention: {
          membershipPresent: true,
          officialContentionSetIds: ["set-2"],
          terminology: "official-initial-contention",
        },
      }),
      mkApp({
        applicationId: "NA-SIB-1",
        applicant: SIBLING,
        appliedString: { sourceRowId: "NA-SIB-1", label: "alpha" }, // overlapping selected string
        officialContention: {
          membershipPresent: true,
          officialContentionSetIds: ["set-1"], // overlapping set
          terminology: "official-initial-contention",
        },
      }),
      mkApp({
        applicationId: "NA-SIB-2",
        applicant: SIBLING,
        appliedString: { sourceRowId: "NA-SIB-2", label: "gamma" },
      }),
    ];
    const document = syntheticDocument(apps, { officialSetCount: 20 });
    const model = buildGodaddyPortfolioViewModel({
      document,
      overlays: overlaysForMulti(),
      rspArtifact: loadEvaluatedMainRspArtifact(),
      organizationSnapshot: multiApplicantOrgSnapshot(),
      organizationConcentration: null,
      organizationContentionPairs: null,
      forecastCatalog: null,
      officialContentionSetCount: 20,
    });

    expect(model.scope.mode).toBe("focal-plus-confirmed-org");
    expect(model.scope.limitation).toBeNull();
    expect(model.scope.includedLegalEntities.map((e) => e.legalName).sort()).toEqual(
      [FOCAL, SIBLING].sort(),
    );
    expect(model.composition.applicationsFiled).toBe(4);
    expect(model.composition.distinctSelectedCurrentStrings).toBe(3); // alpha, beta, gamma
    expect(model.composition.applicationsInOfficialInitialContention).toBe(3);
    expect(model.composition.distinctOfficialContentionSetsTouched).toBe(2); // set-1, set-2 deduped
    expect(model.composition.portfolioExposureShare).toBe(0.75);
    expect(model.explorerRows).toHaveLength(4);
    expect(model.explorerRows.some((r) => r.applicantLegalName === SIBLING)).toBe(true);
    expect(model.explorerRows.every((r) => r.applicantLegalName.length > 0)).toBe(true);
  });

  it("falls back to focal-only when Organization pin is incompatible (does not list siblings)", () => {
    const apps = [
      mkApp({
        applicationId: "NA-FOCAL-1",
        applicant: FOCAL,
        appliedString: { sourceRowId: "NA-FOCAL-1", label: "alpha" },
      }),
      mkApp({
        applicationId: "NA-SIB-1",
        applicant: SIBLING,
        appliedString: { sourceRowId: "NA-SIB-1", label: "gamma" },
      }),
    ];
    const document = syntheticDocument(apps, { pin: "q".repeat(64) });
    const model = buildGodaddyPortfolioViewModel({
      document,
      overlays: overlaysForMulti(),
      rspArtifact: loadEvaluatedMainRspArtifact(),
      organizationSnapshot: multiApplicantOrgSnapshot(PIN), // different pin
      organizationConcentration: null,
      organizationContentionPairs: null,
      forecastCatalog: null,
    });
    expect(model.scope.mode).toBe("focal-applicant");
    expect(model.scope.limitation).toMatch(/incompatible|unavailable/i);
    expect(model.scope.includedLegalEntities).toHaveLength(1);
    expect(model.scope.includedLegalEntities[0]?.legalName).toBe(FOCAL);
    expect(model.composition.applicationsFiled).toBe(1);
    expect(model.organizationCounterparts).toEqual([]);
  });

  it("does not report exposure as zero when contention overlay is unavailable", () => {
    const apps = [
      mkApp({
        applicationId: "NA-FOCAL-1",
        applicant: FOCAL,
        appliedString: { sourceRowId: "NA-FOCAL-1", label: "alpha" },
      }),
    ];
    const document = syntheticDocument(apps, { contentionStatus: "unavailable" });
    const model = buildGodaddyPortfolioViewModel({
      document,
      overlays: overlaysForMulti(),
      rspArtifact: loadEvaluatedMainRspArtifact(),
      organizationSnapshot: null,
      organizationConcentration: null,
      organizationContentionPairs: null,
      forecastCatalog: null,
    });
    expect(model.composition.contentionOverlayAvailable).toBe(false);
    expect(model.composition.portfolioExposureShare).toBeNull();
    expect(model.composition.roundFootprintShare).toBeNull();
  });

  it("does not report authoritative zero awards when unsupported", () => {
    const apps = [
      mkApp({
        applicationId: "NA-FOCAL-1",
        applicant: FOCAL,
        appliedString: { sourceRowId: "NA-FOCAL-1", label: "alpha" },
      }),
    ];
    const document = syntheticDocument(apps);
    const model = buildGodaddyPortfolioViewModel({
      document,
      overlays: overlaysForMulti(),
      rspArtifact: loadEvaluatedMainRspArtifact(),
      organizationSnapshot: null,
      organizationConcentration: null,
      organizationContentionPairs: null,
      forecastCatalog: null,
    });
    expect(model.composition.awardOutcomesSupported).toBe(false);
    expect(model.composition.awardedApplications).toBeNull();
  });

  it("keeps official initial contention distinct from current SCD contested segments", () => {
    const apps = [
      mkApp({
        applicationId: "NA-FOCAL-1",
        applicant: FOCAL,
        appliedString: { sourceRowId: "NA-FOCAL-1", label: "alpha" },
        officialContention: {
          membershipPresent: true,
          officialContentionSetIds: ["set-1"],
          terminology: "official-initial-contention",
        },
      }),
    ];
    // Reveal-day style snapshot → SCD evidence unavailable
    const document = syntheticDocument(apps, {
      snapshotId: "snap-aps-2026-applications-reveal-day-v1",
    });
    const model = buildGodaddyPortfolioViewModel({
      document,
      overlays: overlaysForMulti(),
      rspArtifact: loadEvaluatedMainRspArtifact(),
      organizationSnapshot: null,
      organizationConcentration: null,
      organizationContentionPairs: null,
      forecastCatalog: null,
      officialContentionSetCount: 10,
    });
    expect(model.composition.applicationsInOfficialInitialContention).toBe(1);
    expect(model.compositionSegments.some((s) => s.id === "currently_contested")).toBe(false);
    expect(model.compositionSegments.some((s) => s.id === "scd_unavailable")).toBe(true);
  });
});
