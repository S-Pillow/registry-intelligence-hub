import { describe, expect, it } from "vitest";
import { buildApplicantPositioningVisual } from "@/lib/competitive-landscape-visual";
import {
  GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
  type ParticipantIntelligence,
  type ParticipantRow,
} from "@/lib/participant-intelligence";

function row(
  partial: Partial<ParticipantRow> & Pick<ParticipantRow, "applicantLegalName" | "applicationCount">,
): ParticipantRow {
  return {
    shareOfObservedApplications: 0,
    contestedApplicationCount: 0,
    officialContentionMemberships: 0,
    officialContentionSetsTouched: 0,
    contentionRate: 0,
    regions: [],
    countries: [],
    designationCounts: { idn: 0, brand: 0, community: 0, geographic: 0 },
    applicationIds: [],
    organizationResolutionStatus: "UNRESOLVED",
    confirmedOrganizationId: null,
    confirmedOrganizationName: null,
    identityEvidence: null,
    confirmedReturning: null,
    rankByApplications: 1,
    rankByContentionExposure: 1,
    ...partial,
  };
}

describe("competitive-landscape-visual", () => {
  it("builds scatter points with deterministic exposure and GoDaddy highlight", () => {
    const intelligence = {
      coverage: {} as ParticipantIntelligence["coverage"],
      focalApplicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
      focal: null,
      contentionCounterparts: [],
      participants: [
        row({
          applicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
          applicationCount: 77,
          contestedApplicationCount: 56,
        }),
        row({
          applicantLegalName: "Alpha Registry LLC",
          applicationCount: 10,
          contestedApplicationCount: 5,
        }),
        row({
          applicantLegalName: "Zero Contention Inc",
          applicationCount: 3,
          contestedApplicationCount: 0,
        }),
      ],
    } as ParticipantIntelligence;

    const visual = buildApplicantPositioningVisual(intelligence, {
      contentionOverlayAvailable: true,
      snapshotId: "snap-test",
    });
    expect(visual.status).toBe("available");
    expect(visual.points).toHaveLength(3);
    const gd = visual.points.find((p) => p.isGodaddyFocal)!;
    expect(gd.contentionExposureShare).toBe(0.7273);
    expect(gd.profileHref).toContain("Registry%20Services");
    expect(visual.maxApplications).toBe(77);
    const zero = visual.points.find((p) => p.applicantLegalName === "Zero Contention Inc")!;
    expect(zero.contentionExposureShare).toBe(0);
  });

  it("flags missing contention overlay without inventing exposure", () => {
    const intelligence = {
      coverage: {} as ParticipantIntelligence["coverage"],
      focalApplicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
      focal: null,
      contentionCounterparts: [],
      participants: [
        row({
          applicantLegalName: "Solo",
          applicationCount: 2,
          contestedApplicationCount: 0,
        }),
      ],
    } as ParticipantIntelligence;
    const visual = buildApplicantPositioningVisual(intelligence, {
      contentionOverlayAvailable: false,
    });
    expect(visual.reason).toMatch(/unavailable/i);
  });
});
