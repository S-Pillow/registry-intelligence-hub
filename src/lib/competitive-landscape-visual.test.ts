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
  it("builds scatter points with deterministic exposure, GoDaddy highlight, and overlap groups", () => {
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
          applicantLegalName: "Twin A",
          applicationCount: 2,
          contestedApplicationCount: 1,
        }),
        row({
          applicantLegalName: "Twin B",
          applicationCount: 2,
          contestedApplicationCount: 1,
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
    expect(visual.points).toHaveLength(5);
    expect(visual.plotIndependentOfTableFilters).toBe(true);
    const gd = visual.points.find((p) => p.isGodaddyFocal)!;
    expect(gd.contentionExposureShare).toBe(0.7273);
    expect(visual.maxApplications).toBe(77);
    const twin = visual.coordinateGroups.find((g) => g.applicationCount === 2 && g.points.length === 2);
    expect(twin).toBeTruthy();
    expect(twin!.points.map((p) => p.applicantLegalName).sort()).toEqual(["Twin A", "Twin B"]);
  });

  it("withholds vertical exposure when contention overlay is unavailable (not zero)", () => {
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
    expect(visual.status).toBe("withheld");
    expect(visual.coordinateGroups).toHaveLength(0);
    expect(visual.points[0]?.contentionExposureShare).toBeNull();
    expect(visual.points[0]?.contestedApplicationCount).toBeNull();
    expect(visual.reason).toMatch(/withheld/i);
  });
});
