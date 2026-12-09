import { describe, expect, it } from "vitest";
import { searchExactGtld, normalizeGtldSearchQuery } from "@/lib/gtld-exact-search";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";
import type { RegistryMarketOverviewModel } from "@/lib/market-baseline-ui";
import { CONTENTION_MEMBERSHIP_SCHEMA_VERSION } from "@/reveal-day-2026/contention-membership-types";
import { PUBLICATION_SCHEMA_VERSION_V20 } from "@/reveal-day-2026/publication-v2-types";
import { REGISTRY_BROWSER_APPLICATION_PAYLOAD_VERSION_V20 } from "@/lib/registry-applications-document-v2";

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

function makeDocument(labels: string[]): RegistryApplicationsDocumentV2 {
  return {
    payloadVersion: REGISTRY_BROWSER_APPLICATION_PAYLOAD_VERSION_V20,
    payloadMode: "promoted-2026",
    snapshotId: "snap-test",
    snapshotContentHash: "a".repeat(64),
    publicationSchemaVersion: PUBLICATION_SCHEMA_VERSION_V20,
    publishedAt: "2026-10-07T15:41:26.522Z",
    retrievedAt: "2026-10-08T04:12:50Z",
    checkedAt: "2026-10-08T11:00:00Z",
    parserVersion: "test",
    normalizerVersion: "test",
    source: { name: "ICANN APS", url: "https://example.test", evidenceClass: "authoritative" },
    limitations: [],
    disclosureKeys: [],
    officialAggregates: {
      officialApplicationCount: labels.length,
      officialApplicantCount: 1,
      provenance: {
        sourceName: "ICANN APS Statistics",
        sourceUrl: "https://example.test/stats",
        retrievedAt: "2026-10-08T04:12:50Z",
        contentSha256: "5".repeat(64),
      },
    },
    applicationRecordCoverage: {
      observed: labels.length,
      official: labels.length,
      completeness: "complete",
      knownExcludedRecords: [],
    },
    officialApplications: labels.length,
    observedApplicationRecords: labels.length,
    officialApplicants: 1,
    knownExcludedRecords: [],
    bundleManifest: {
      officialAggregatesContentSha256: "5".repeat(64),
      coverageDescriptorSha256: "d".repeat(64),
      applicationGraphContentSha256: "a".repeat(64),
    },
    rawSha256: "b".repeat(64),
    contentionOverlay: {
      status: "unavailable",
      schemaVersion: CONTENTION_MEMBERSHIP_SCHEMA_VERSION,
      snapshotId: null,
      sidecarContentSha256: null,
      rawSha256: null,
      applicationPublicationPinHash: null,
      officialContentionSetCount: null,
      joinedMemberCount: null,
      reason: "test",
    },
    applications: labels.map((label, i) => ({
      applicationId: `APP-${i}`,
      applicant: "Example Applicant",
      country: "US",
      region: "NA",
      applicationStatus: "Active",
      processingStage: "Evaluation",
      applicationType: "Standard",
      designations: {
        brand: false,
        community: false,
        geoSelfDesignated: false,
        geoStringReviewConfirmed: false,
        idn: false,
      },
      labels: emptyLabels(),
      appliedString: { sourceRowId: `APP-${i}`, label },
    })),
  };
}

function makeMarket(tlds: string[]): RegistryMarketOverviewModel {
  return {
    status: "READY",
    userMessage: "ok",
    sourceReportingPeriod: "2025-06",
    sourcePeriodLabel: "June 2025",
    sourceSystemLabel: "ICANN Monthly Registry Reports — Transactions",
    publicationContentSha256: "c".repeat(64),
    publicationShaShort: "cccc",
    coverage: {
      tldCountInPublication: tlds.length,
      availableAtSourcePeriod: tlds.length,
      missingAtSourcePeriod: 0,
    },
    domainBaseRanking: tlds.map((tld, i) => ({
      rank: i + 1,
      tldAsciiLabel: tld,
      displayLabel: `.${tld}`,
      href: `/market/${tld}`,
      totalDomains: 1000 - i,
      monthOverMonthGrowth: null,
    })),
    monthOverMonthGrowthRanking: [],
    currentPeriodRows: tlds.map((tld) => ({
      tldAsciiLabel: tld,
      displayLabel: `.${tld}`,
      href: `/market/${tld}`,
      availability: "AVAILABLE" as const,
      dataStateLabel: "Available" as const,
      totalDomains: 1000,
      monthOverMonthGrowth: null,
      yearOverYearGrowth: null,
      registrarBreadth: null,
      topRegistrarShare: null,
    })),
  };
}

describe("gtld-exact-search", () => {
  it("normalizes leading dots, case, and whitespace", () => {
    expect(normalizeGtldSearchQuery("  .HuB ")).toBe("hub");
    expect(normalizeGtldSearchQuery("APP")).toBe("app");
  });

  it("returns proposed-only matches to explore", () => {
    const result = searchExactGtld({
      query: ".hub",
      document: makeDocument(["hub", "ion"]),
      marketOverview: makeMarket(["com", "net"]),
    });
    expect(result.status).toBe("match");
    if (result.status !== "match") return;
    expect(result.hits).toHaveLength(1);
    expect(result.hits[0].kind).toBe("proposed");
    expect(result.hits[0].href).toBe("/explore?exactLabel=hub&q=hub");
  });

  it("returns existing-only matches to market detail", () => {
    const result = searchExactGtld({
      query: "com",
      document: makeDocument(["hub"]),
      marketOverview: makeMarket(["com", "net"]),
    });
    expect(result.status).toBe("match");
    if (result.status !== "match") return;
    expect(result.hits).toHaveLength(1);
    expect(result.hits[0].kind).toBe("existing");
    expect(result.hits[0].href).toBe("/market/com");
  });

  it("returns both when catalogs overlap", () => {
    const result = searchExactGtld({
      query: "app",
      document: makeDocument(["app"]),
      marketOverview: makeMarket(["app", "com"]),
    });
    expect(result.status).toBe("match");
    if (result.status !== "match") return;
    expect(result.hits.map((h) => h.kind).sort()).toEqual(["existing", "proposed"]);
  });

  it("explains absence when catalogs are ready", () => {
    const result = searchExactGtld({
      query: "zzzznotreal",
      document: makeDocument(["hub"]),
      marketOverview: makeMarket(["com"]),
    });
    expect(result.status).toBe("absent");
  });

  it("does not treat substring as exact match", () => {
    const result = searchExactGtld({
      query: "hu",
      document: makeDocument(["hub"]),
      marketOverview: makeMarket(["com"]),
    });
    expect(result.status).toBe("absent");
  });

  it("distinguishes unavailable catalogs from absence", () => {
    const result = searchExactGtld({
      query: "hub",
      document: null,
      marketOverview: { status: "PUBLICATION_ABSENT" } as RegistryMarketOverviewModel,
      proposedCatalogAvailable: false,
    });
    expect(result.status).toBe("catalog-unavailable");
  });
});
