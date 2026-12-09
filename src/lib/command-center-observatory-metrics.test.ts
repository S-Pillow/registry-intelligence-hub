import { describe, expect, it } from "vitest";
import {
  buildApplicantConcentration,
  buildContentionExposure,
} from "@/lib/command-center-observatory-metrics";
import { buildCommandCenterIntelligenceV2 } from "@/lib/command-center-intelligence-v2";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";
import { CONTENTION_MEMBERSHIP_SCHEMA_VERSION } from "@/reveal-day-2026/contention-membership-types";
import { PUBLICATION_SCHEMA_VERSION_V20 } from "@/reveal-day-2026/publication-v2-types";
import { REGISTRY_BROWSER_APPLICATION_PAYLOAD_VERSION_V20 } from "@/lib/registry-applications-document-v2";
import {
  DEFAULT_CLAIM_ACTUALITY_STATE,
  type ClaimActualityState,
} from "@/reveal-day-2026/claim-actuality";
import { formatCoveragePercent } from "@/lib/command-center-observatory-metrics";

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

function makeDoc(apps: Array<{
  id: string;
  applicant: string;
  label: string;
  sets?: string[];
}>): RegistryApplicationsDocumentV2 {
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
      officialApplicationCount: apps.length,
      officialApplicantCount: new Set(apps.map((a) => a.applicant)).size,
      provenance: {
        sourceName: "ICANN APS Statistics",
        sourceUrl: "https://example.test/stats",
        retrievedAt: "2026-10-08T04:12:50Z",
        contentSha256: "5".repeat(64),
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
      officialAggregatesContentSha256: "5".repeat(64),
      coverageDescriptorSha256: "d".repeat(64),
      applicationGraphContentSha256: "a".repeat(64),
    },
    rawSha256: "b".repeat(64),
    contentionOverlay: {
      status: "available",
      schemaVersion: CONTENTION_MEMBERSHIP_SCHEMA_VERSION,
      snapshotId: "snap-c",
      sidecarContentSha256: "c".repeat(64),
      rawSha256: "d".repeat(64),
      applicationPublicationPinHash: "a".repeat(64),
      officialContentionSetCount: 2,
      joinedMemberCount: 3,
    },
    applications: apps.map((app) => ({
      applicationId: app.id,
      applicant: app.applicant,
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
      appliedString: { sourceRowId: app.id, label: app.label },
      officialContention:
        app.sets && app.sets.length > 0
          ? {
              membershipPresent: true as const,
              officialContentionSetIds: app.sets,
              terminology: "official-initial-contention" as const,
            }
          : {
              membershipPresent: false as const,
              officialContentionSetIds: [],
              terminology: "official-initial-contention" as const,
            },
    })),
  };
}

function promotedClaim(): ClaimActualityState {
  return {
    ...DEFAULT_CLAIM_ACTUALITY_STATE,
    round2026ApplicationActuality: "REAL_SOURCE_READY",
    promotedAt: "2026-10-08T11:15:41.522Z",
    snapshotId: "snap-test",
    snapshotContentHash: "a".repeat(64),
    rawSha256: "b".repeat(64),
    stewardApprovalId: "stew",
    productApprovalId: "prod",
    promotionGates: {
      snapshotValidated: true,
      parserPassed: true,
      normalizationPassed: true,
      provenanceRecorded: true,
      validationPassed: true,
      contaminationClear: true,
    },
  };
}

describe("command-center-observatory-metrics", () => {
  it("ranks applicants and computes HHI over the full distribution", () => {
    // Shares: A=3/6=0.5, B=2/6≈0.333, C=1/6≈0.167
    // HHI = 10000 * (0.5^2 + (1/3)^2 + (1/6)^2) = 10000 * (0.25 + 0.1111... + 0.02777...) = 3888.89
    const doc = makeDoc([
      { id: "1", applicant: "Alpha", label: "a" },
      { id: "2", applicant: "Alpha", label: "b" },
      { id: "3", applicant: "Alpha", label: "c" },
      { id: "4", applicant: "Beta", label: "d" },
      { id: "5", applicant: "Beta", label: "e" },
      { id: "6", applicant: "Gamma", label: "f" },
    ]);
    const metrics = buildApplicantConcentration(doc);
    expect(metrics).not.toBeNull();
    expect(metrics!.ranked[0]).toMatchObject({ applicant: "Alpha", applicationCount: 3, rank: 1 });
    expect(metrics!.topFiveShare).toBe(1);
    expect(metrics!.hhi).toBeCloseTo(3888.89, 1);
    expect(metrics!.representedApplicationCount).toBe(6);
  });

  it("deduplicates contention exposure by application id", () => {
    const doc = makeDoc([
      { id: "1", applicant: "A", label: "x", sets: ["1", "2"] },
      { id: "2", applicant: "B", label: "y", sets: ["1"] },
      { id: "3", applicant: "C", label: "z", sets: [] },
    ]);
    const intelligence = buildCommandCenterIntelligenceV2({
      document: doc,
      claimActuality: promotedClaim(),
    });
    const exposure = buildContentionExposure(doc, intelligence);
    expect(exposure.status).toBe("available");
    if (exposure.status !== "available") return;
    expect(exposure.applicationsInContention).toBe(2);
    expect(exposure.share).toBeCloseTo(2 / 3, 4);
  });

  it("handles zero denominator coverage percent", () => {
    expect(formatCoveragePercent(0, 0)).toBe("—");
    expect(formatCoveragePercent(1614, 1615)).toBe("99.94%");
  });
});
