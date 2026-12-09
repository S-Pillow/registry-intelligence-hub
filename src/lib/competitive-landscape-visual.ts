/**
 * VI-05 Competitive Landscape visual intelligence.
 */

import {
  GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
  type ParticipantIntelligence,
  type ParticipantRow,
} from "@/lib/participant-intelligence";
import { applicantProfileHref } from "@/lib/applicant-intelligence";
import {
  buildApplicantConcentration,
  type ApplicantConcentrationMetrics,
} from "@/lib/command-center-observatory-metrics";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";
import type { OrganizationConcentrationModel } from "@/lib/organization-concentration";
import type { OrganizationContentionPairModel } from "@/lib/organization-contention-pairs";
import { organizationProfileHref } from "@/lib/organization-intelligence";
import { contentionPageHref } from "@/lib/contention-intelligence";

function roundShare(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export type ApplicantPositionPoint = {
  applicantLegalName: string;
  applicationCount: number;
  contestedApplicationCount: number | null;
  /** Distinct contested applications / eligible applications — null when contention unavailable. */
  contentionExposureShare: number | null;
  isGodaddyFocal: boolean;
  profileHref: string;
};

export type ScatterCoordinateGroup = {
  key: string;
  applicationCount: number;
  contentionExposureShare: number;
  contestedApplicationCountSum: number;
  points: ApplicantPositionPoint[];
  includesGodaddyFocal: boolean;
};

export type ApplicantPositioningVisual = {
  status: "available" | "withheld" | "unavailable";
  reason: string | null;
  points: ApplicantPositionPoint[];
  /** Groups of identical (x,y) coordinates for overlap handling — no jitter. */
  coordinateGroups: ScatterCoordinateGroup[];
  maxApplications: number;
  populationLabel: string;
  measure: string;
  xAxisLabel: string;
  yAxisLabel: string;
  source: string;
  contentionOverlayAvailable: boolean;
  plotIndependentOfTableFilters: boolean;
};

export type CompetitiveRelationshipRow = {
  kind: "applicant" | "organization";
  name: string;
  sharedSetCount: number;
  focalSetCount: number | null;
  counterpartSetCount: number | null;
  jaccard: number | null;
  profileHref: string;
  drilldownHref: string;
};

export type CompetitiveLandscapeVisualModel = {
  positioning: ApplicantPositioningVisual;
  concentration: ApplicantConcentrationMetrics | null;
  organizationTopShares: {
    available: boolean;
    top5ApplicationShare: number | null;
    top10ApplicationShare: number | null;
    subsetDisclaimer: string | null;
  };
  applicantRelationships: CompetitiveRelationshipRow[];
  organizationRelationships: CompetitiveRelationshipRow[];
  godaddyHref: string;
};

function jaccard(shared: number, a: number, b: number): number | null {
  if (a <= 0 || b <= 0 || shared < 0) return null;
  const union = a + b - shared;
  if (union <= 0) return null;
  return roundShare(shared / union);
}

function exposureKey(apps: number, share: number): string {
  return `${apps}|${share.toFixed(4)}`;
}

export function buildApplicantPositioningVisual(
  intelligence: ParticipantIntelligence,
  opts?: { contentionOverlayAvailable?: boolean; snapshotId?: string | null },
): ApplicantPositioningVisual {
  const contentionOverlayAvailable = opts?.contentionOverlayAvailable ?? true;
  const participants = intelligence.participants;
  if (participants.length === 0) {
    return {
      status: "unavailable",
      reason: "No represented Applicants in the active publication.",
      points: [],
      coordinateGroups: [],
      maxApplications: 0,
      populationLabel: "0 Applicants",
      measure: "Applicant portfolio position",
      xAxisLabel: "Represented applications",
      yAxisLabel: "Share of applications in official initial contention",
      source: "Represented application rows",
      contentionOverlayAvailable,
      plotIndependentOfTableFilters: true,
    };
  }

  const points: ApplicantPositionPoint[] = participants.map((p: ParticipantRow) => {
    const exposure =
      contentionOverlayAvailable && p.applicationCount > 0
        ? roundShare(p.contestedApplicationCount / p.applicationCount)
        : contentionOverlayAvailable && p.applicationCount === 0
          ? 0
          : null;
    return {
      applicantLegalName: p.applicantLegalName,
      applicationCount: p.applicationCount,
      contestedApplicationCount: contentionOverlayAvailable ? p.contestedApplicationCount : null,
      contentionExposureShare: exposure,
      isGodaddyFocal: p.applicantLegalName === GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
      profileHref: applicantProfileHref(p.applicantLegalName),
    };
  });

  if (!contentionOverlayAvailable) {
    return {
      status: "withheld",
      reason:
        "Official contention overlay unavailable — vertical exposure axis withheld (not plotted as zero). Applicant portfolio counts remain in the accessible table and concentration panel.",
      points,
      coordinateGroups: [],
      maxApplications: Math.max(...points.map((p) => p.applicationCount), 1),
      populationLabel: `${points.length.toLocaleString("en-US")} Applicants · full eligible population`,
      measure: "Applicant portfolio size vs official initial contention exposure",
      xAxisLabel: "Represented applications (count)",
      yAxisLabel: "Distinct apps in official initial contention / Applicant apps",
      source: `Represented application rows · snapshot ${opts?.snapshotId ?? "active publication"}`,
      contentionOverlayAvailable: false,
      plotIndependentOfTableFilters: true,
    };
  }

  const groupMap = new Map<string, ScatterCoordinateGroup>();
  for (const p of points) {
    const share = p.contentionExposureShare ?? 0;
    const key = exposureKey(p.applicationCount, share);
    const existing = groupMap.get(key);
    if (existing) {
      existing.points.push(p);
      existing.includesGodaddyFocal = existing.includesGodaddyFocal || p.isGodaddyFocal;
      existing.contestedApplicationCountSum += p.contestedApplicationCount ?? 0;
    } else {
      groupMap.set(key, {
        key,
        applicationCount: p.applicationCount,
        contentionExposureShare: share,
        contestedApplicationCountSum: p.contestedApplicationCount ?? 0,
        points: [p],
        includesGodaddyFocal: p.isGodaddyFocal,
      });
    }
  }

  const coordinateGroups = [...groupMap.values()].sort(
    (a, b) =>
      b.applicationCount - a.applicationCount
      || b.contentionExposureShare - a.contentionExposureShare
      || a.key.localeCompare(b.key),
  );

  return {
    status: "available",
    reason: null,
    points,
    coordinateGroups,
    maxApplications: Math.max(...points.map((p) => p.applicationCount), 1),
    populationLabel: `${points.length.toLocaleString("en-US")} Applicants · full eligible population`,
    measure: "Applicant portfolio size vs official initial contention exposure",
    xAxisLabel: "Represented applications (count)",
    yAxisLabel: "Distinct apps in official initial contention / Applicant apps",
    source: `Represented application rows · snapshot ${opts?.snapshotId ?? "active publication"}`,
    contentionOverlayAvailable: true,
    plotIndependentOfTableFilters: true,
  };
}

export function buildCompetitiveLandscapeVisual(input: {
  document: RegistryApplicationsDocumentV2;
  intelligence: ParticipantIntelligence;
  organizationConcentration?: OrganizationConcentrationModel | null;
  organizationContentionPairs?: OrganizationContentionPairModel | null;
}): CompetitiveLandscapeVisualModel {
  const {
    document,
    intelligence,
    organizationConcentration = null,
    organizationContentionPairs = null,
  } = input;

  const positioning = buildApplicantPositioningVisual(intelligence, {
    contentionOverlayAvailable: document.contentionOverlay.status === "available",
    snapshotId: document.snapshotId,
  });
  const concentration = buildApplicantConcentration(document);

  const focalSets = intelligence.participants.find(
    (p) => p.applicantLegalName === GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
  )?.officialContentionSetsTouched ?? null;

  const applicantRelationships: CompetitiveRelationshipRow[] = (
    intelligence.contentionCounterparts ?? []
  )
    .slice()
    .sort(
      (a, b) =>
        b.sharedContentionSets - a.sharedContentionSets
        || a.applicantLegalName.localeCompare(b.applicantLegalName),
    )
    .slice(0, 10)
    .map((c) => {
      const counterpart = intelligence.participants.find(
        (p) => p.applicantLegalName === c.applicantLegalName,
      );
      const counterpartSets = counterpart?.officialContentionSetsTouched ?? null;
      return {
        kind: "applicant" as const,
        name: c.applicantLegalName,
        sharedSetCount: c.sharedContentionSets,
        focalSetCount: focalSets,
        counterpartSetCount: counterpartSets,
        jaccard:
          focalSets != null && counterpartSets != null
            ? jaccard(c.sharedContentionSets, focalSets, counterpartSets)
            : null,
        profileHref: applicantProfileHref(c.applicantLegalName),
        drilldownHref: contentionPageHref({ q: c.applicantLegalName }),
      };
    });

  const orgSetByKey = new Map(
    (organizationConcentration?.organizations ?? []).map(
      (o) => [o.organizationKey, o.distinctContentionSetsTouched] as const,
    ),
  );
  const focalOrgSets =
    organizationConcentration?.godaddyRelative?.distinctOfficialContentionSetsTouched ?? null;

  const organizationRelationships: CompetitiveRelationshipRow[] =
    organizationContentionPairs?.godaddy?.counterparts
      ?.slice()
      .sort(
        (a, b) =>
          b.sharedSetCount - a.sharedSetCount
          || a.organizationName.localeCompare(b.organizationName),
      )
      .slice(0, 10)
      .map((c) => {
        const counterpartSetCount = orgSetByKey.get(c.organizationKey) ?? null;
        const drill = c.sharedSetIds?.[0]
          ? contentionPageHref({ set: c.sharedSetIds[0] })
          : organizationProfileHref(c.organizationKey);
        return {
          kind: "organization" as const,
          name: c.organizationName,
          sharedSetCount: c.sharedSetCount,
          focalSetCount: focalOrgSets,
          counterpartSetCount,
          jaccard:
            focalOrgSets != null && counterpartSetCount != null
              ? jaccard(c.sharedSetCount, focalOrgSets, counterpartSetCount)
              : null,
          profileHref: organizationProfileHref(c.organizationKey),
          drilldownHref: drill,
        };
      }) ?? [];

  return {
    positioning,
    concentration,
    organizationTopShares: {
      available: Boolean(organizationConcentration),
      top5ApplicationShare:
        organizationConcentration?.topShares.top5ApplicationShareOfConfirmedSubset ?? null,
      top10ApplicationShare:
        organizationConcentration?.topShares.top10ApplicationShareOfConfirmedSubset ?? null,
      subsetDisclaimer: organizationConcentration?.disclosure.subsetDisclaimer ?? null,
    },
    applicantRelationships,
    organizationRelationships,
    godaddyHref: "/godaddy",
  };
}
