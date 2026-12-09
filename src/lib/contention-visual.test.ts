import { describe, expect, it } from "vitest";
import {
  buildContentionIntensityVisual,
  buildContentionRelationshipVisual,
  median,
} from "@/lib/contention-visual";
import type {
  ContentionIntelligence,
  ContentionMemberRow,
  ContentionSetRow,
} from "@/lib/contention-intelligence";
import { GODADDY_FOCAL_APPLICANT_LEGAL_NAME } from "@/lib/participant-intelligence";

function member(
  partial: Partial<ContentionMemberRow> &
    Pick<ContentionMemberRow, "applicationId" | "applicantLegalName" | "appliedForString">,
): ContentionMemberRow {
  return {
    region: "NA",
    isGodaddyApplicant: partial.applicantLegalName === GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
    organizationResolutionStatus: "UNRESOLVED",
    confirmedOrganizationName: null,
    applicantWebsiteHost: null,
    applicantWebsiteUrl: null,
    directParentLegalName: null,
    ultimateParentLegalName: null,
    ultimateControlLegalName: null,
    evidenceExplanationLines: [],
    brandApplicationCount: 0,
    applicationCount: 1,
    rspPublicPostureLabel: "n/a",
    exploreApplicationHref: "/explore",
    exploreApplicantHref: "/competitive-landscape",
    competitiveLandscapeHref: "/competitive-landscape",
    ...partial,
  };
}

function set(partial: Partial<ContentionSetRow> & Pick<ContentionSetRow, "setId" | "members">): ContentionSetRow {
  const members = partial.members;
  const applicants = new Set(members.map((m) => m.applicantLegalName));
  return {
    appliedForStrings: [...new Set(members.map((m) => m.appliedForString))],
    totalApplications: members.length,
    godaddyApplications: members.filter((m) => m.isGodaddyApplicant).length,
    nonGodaddyApplications: members.filter((m) => !m.isGodaddyApplicant).length,
    distinctApplicants: applicants.size,
    distinctCounterpartApplicants: [...applicants].filter(
      (n) => n !== GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
    ).length,
    includesGodaddy: members.some((m) => m.isGodaddyApplicant),
    publicRspContextSummary: "",
    ...partial,
  };
}

describe("contention-visual", () => {
  it("computes median and intensity shares on a compatible set population", () => {
    expect(median([2, 5, 3])).toBe(3);
    expect(median([2, 4])).toBe(3);

    const sets = [
      set({
        setId: "1",
        members: [
          member({ applicationId: "A1", applicantLegalName: "Alpha", appliedForString: "alpha" }),
          member({ applicationId: "A2", applicantLegalName: "Beta", appliedForString: "alpha" }),
        ],
      }),
      set({
        setId: "2",
        members: [
          member({
            applicationId: "G1",
            applicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
            appliedForString: "hub",
          }),
          member({ applicationId: "C1", applicantLegalName: "Other", appliedForString: "hub" }),
          member({ applicationId: "C2", applicantLegalName: "Third", appliedForString: "hub" }),
          member({ applicationId: "C3", applicantLegalName: "Fourth", appliedForString: "hub" }),
          member({ applicationId: "C4", applicantLegalName: "Fifth", appliedForString: "hub" }),
        ],
      }),
      set({
        setId: "3",
        members: [
          member({ applicationId: "D1", applicantLegalName: "Delta", appliedForString: "delta" }),
          member({ applicationId: "D2", applicantLegalName: "Echo", appliedForString: "delta" }),
          member({ applicationId: "D3", applicantLegalName: "Foxtrot", appliedForString: "delta" }),
        ],
      }),
    ];

    const intel = {
      focalApplicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
      metrics: {
        officialSets: 3,
        officialMemberships: 10,
        godaddyMemberships: 1,
        uniqueGodaddySets: 1,
        uniqueCounterpartApplicants: 1,
        counterpartMembershipsInGodaddySets: 4,
        averageMembersPerSet: 0,
        largestSetSize: 5,
        largestGodaddySetSize: 5,
      },
      sets,
      godaddySets: [sets[1]!],
      asOf: {
        snapshotId: "snap-app",
        publishedAt: "2026-11-19T00:00:00.000Z",
        retrievedAt: "2026-11-19T00:00:00.000Z",
        checkedAt: "2026-11-19T00:00:00.000Z",
        contentionSnapshotId: "snap-cont",
        terminology: "official-initial-contention",
      },
      participantIntelligence: {} as ContentionIntelligence["participantIntelligence"],
      rspIntelligence: {} as ContentionIntelligence["rspIntelligence"],
    } as ContentionIntelligence;

    const visual = buildContentionIntensityVisual(intel, sets);
    expect(visual.status).toBe("available");
    expect(visual.setCount).toBe(3);
    expect(visual.distinctApplications).toBe(10);
    expect(visual.godaddySetFootprint).toBe(1);
    expect(visual.medianApplicationsPerSet).toBe(3);
    expect(visual.shareTwoApplicationSets).toBe(0.3333);
    expect(visual.shareFiveOrMoreApplicationSets).toBe(0.3333);
    expect(visual.largestSetSize).toBe(5);
  });

  it("builds relationship nodes with GoDaddy identification and accessible membership list", () => {
    const selected = set({
      setId: "97",
      members: [
        member({
          applicationId: "G1",
          applicantLegalName: GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
          appliedForString: "shop",
        }),
        member({
          applicationId: "X1",
          applicantLegalName: "XYZ.COM LLC",
          appliedForString: "shop",
        }),
        member({
          applicationId: "X2",
          applicantLegalName: "XYZ.COM LLC",
          appliedForString: "shop",
        }),
      ],
    });
    const visual = buildContentionRelationshipVisual(selected);
    expect(visual.status).toBe("available");
    expect(visual.nodes).toHaveLength(2);
    expect(visual.nodes[0]?.isGodaddyFocal).toBe(true);
    expect(visual.nodes.find((n) => n.label === "XYZ.COM LLC")?.applicationCount).toBe(2);
    expect(visual.includesGodaddy).toBe(true);
  });

  it("returns unavailable relationship when no set is selected", () => {
    expect(buildContentionRelationshipVisual(null).status).toBe("unavailable");
  });

  it("keeps crowded set membership exact without inventing edges", () => {
    const members = Array.from({ length: 12 }, (_, i) =>
      member({
        applicationId: `A${i}`,
        applicantLegalName: `Applicant ${String(i).padStart(2, "0")}`,
        appliedForString: "agent",
      }),
    );
    const visual = buildContentionRelationshipVisual(
      set({ setId: "2", members }),
    );
    expect(visual.nodes).toHaveLength(12);
    expect(visual.totalApplications).toBe(12);
    expect(visual.distinctApplicants).toBe(12);
  });
});

describe("contention relationship navigation paths", () => {
  it("applicant profile hrefs remain app-relative for Next Link / withBasePath", async () => {
    const { withBasePath, HUB_BASE_PATH } = await import("@/lib/hub-paths");
    const { applicantProfileHref } = await import("@/lib/applicant-intelligence");
    const href = applicantProfileHref("OPENAI OPCO, LLC");
    expect(href.startsWith("/applicant?")).toBe(true);
    expect(withBasePath(href)).toBe(`${HUB_BASE_PATH}${href}`);
  });
});

