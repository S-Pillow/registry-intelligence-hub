/**
 * VI-05 Contention visual intelligence — intensity stats and selected-set relationships.
 */

import type {
  ContentionIntelligence,
  ContentionSetRow,
} from "@/lib/contention-intelligence";
import { applicantProfileHref } from "@/lib/applicant-intelligence";
import { GODADDY_FOCAL_APPLICANT_LEGAL_NAME } from "@/lib/participant-intelligence";

function roundShare(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export type ContentionIntensityVisual = {
  status: "available" | "unavailable";
  reason: string | null;
  setCount: number;
  membershipCount: number;
  distinctApplications: number;
  distinctApplicants: number;
  godaddySetFootprint: number;
  medianApplicationsPerSet: number | null;
  meanApplicationsPerSet: number | null;
  largestSetSize: number;
  shareTwoApplicationSets: number | null;
  shareFiveOrMoreApplicationSets: number | null;
  sizeBuckets: Array<{
    label: string;
    minSize: number;
    maxSize: number | null;
    setCount: number;
    share: number;
  }>;
  snapshotId: string;
  contentionSnapshotId: string | null;
  observedAt: string;
  measure: string;
  denominatorLabel: string;
  source: string;
};

export type ContentionRelationshipNode = {
  id: string;
  kind: "applicant";
  label: string;
  applicationCount: number;
  stringLabels: string[];
  isGodaddyFocal: boolean;
  profileHref: string;
};

export type ContentionRelationshipVisual = {
  status: "available" | "unavailable";
  reason: string | null;
  setId: string;
  stringLabels: string[];
  totalApplications: number;
  distinctApplicants: number;
  includesGodaddy: boolean;
  nodes: ContentionRelationshipNode[];
  measure: string;
  source: string;
};

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2;
  }
  return sorted[mid]!;
}

export function buildContentionIntensityVisual(
  intel: ContentionIntelligence,
  setUniverse: ContentionSetRow[] = intel.sets,
): ContentionIntensityVisual {
  const sizes = setUniverse.map((s) => s.totalApplications);
  const setCount = setUniverse.length;
  if (setCount === 0) {
    return {
      status: "unavailable",
      reason: "No official contention sets in the selected population.",
      setCount: 0,
      membershipCount: 0,
      distinctApplications: 0,
      distinctApplicants: 0,
      godaddySetFootprint: 0,
      medianApplicationsPerSet: null,
      meanApplicationsPerSet: null,
      largestSetSize: 0,
      shareTwoApplicationSets: null,
      shareFiveOrMoreApplicationSets: null,
      sizeBuckets: [],
      snapshotId: intel.asOf.snapshotId,
      contentionSnapshotId: intel.asOf.contentionSnapshotId,
      observedAt: intel.asOf.checkedAt || intel.asOf.publishedAt,
      measure: "Official contention set size distribution",
      denominatorLabel: "selected official contention set population",
      source: intel.asOf.terminology,
    };
  }

  const appIds = new Set<string>();
  const applicants = new Set<string>();
  let membershipCount = 0;
  for (const set of setUniverse) {
    for (const m of set.members) {
      appIds.add(m.applicationId);
      applicants.add(m.applicantLegalName);
      membershipCount += 1;
    }
  }

  const two = setUniverse.filter((s) => s.totalApplications === 2).length;
  const fivePlus = setUniverse.filter((s) => s.totalApplications >= 5).length;
  const sum = sizes.reduce((n, v) => n + v, 0);

  const bucketsSpec: Array<{ label: string; minSize: number; maxSize: number | null }> = [
    { label: "2 apps", minSize: 2, maxSize: 2 },
    { label: "3–4 apps", minSize: 3, maxSize: 4 },
    { label: "5+ apps", minSize: 5, maxSize: null },
  ];
  const sizeBuckets = bucketsSpec.map((b) => {
    const count = setUniverse.filter((s) => {
      if (s.totalApplications < b.minSize) return false;
      if (b.maxSize != null && s.totalApplications > b.maxSize) return false;
      return true;
    }).length;
    return {
      ...b,
      setCount: count,
      share: roundShare(count / setCount),
    };
  });

  return {
    status: "available",
    reason: null,
    setCount,
    membershipCount,
    distinctApplications: appIds.size,
    distinctApplicants: applicants.size,
    godaddySetFootprint: setUniverse.filter((s) => s.includesGodaddy).length,
    medianApplicationsPerSet: median(sizes),
    meanApplicationsPerSet: Math.round((sum / setCount) * 100) / 100,
    largestSetSize: Math.max(...sizes),
    shareTwoApplicationSets: roundShare(two / setCount),
    shareFiveOrMoreApplicationSets: roundShare(fivePlus / setCount),
    sizeBuckets,
    snapshotId: intel.asOf.snapshotId,
    contentionSnapshotId: intel.asOf.contentionSnapshotId,
    observedAt: intel.asOf.checkedAt || intel.asOf.publishedAt,
    measure: "Official contention set size distribution",
    denominatorLabel: `${setCount} official contention sets in the selected population`,
    source: `${intel.asOf.terminology} · app ${intel.asOf.snapshotId} · contention ${intel.asOf.contentionSnapshotId ?? "—"}`,
  };
}

export function buildContentionRelationshipVisual(
  set: ContentionSetRow | null,
): ContentionRelationshipVisual {
  if (!set) {
    return {
      status: "unavailable",
      reason: "Select an official contention set to inspect membership relationships.",
      setId: "",
      stringLabels: [],
      totalApplications: 0,
      distinctApplicants: 0,
      includesGodaddy: false,
      nodes: [],
      measure: "Selected official contention set membership",
      source: "Official initial contention overlay",
    };
  }

  const byApplicant = new Map<
    string,
    { applicationIds: string[]; stringLabels: Set<string>; isGodaddy: boolean }
  >();
  for (const m of set.members) {
    const acc = byApplicant.get(m.applicantLegalName) ?? {
      applicationIds: [],
      stringLabels: new Set<string>(),
      isGodaddy: m.isGodaddyApplicant,
    };
    acc.applicationIds.push(m.applicationId);
    if (m.appliedForString) acc.stringLabels.add(m.appliedForString);
    acc.isGodaddy = acc.isGodaddy || m.isGodaddyApplicant;
    byApplicant.set(m.applicantLegalName, acc);
  }

  const nodes: ContentionRelationshipNode[] = [...byApplicant.entries()]
    .map(([name, acc]) => ({
      id: name,
      kind: "applicant" as const,
      label: name,
      applicationCount: acc.applicationIds.length,
      stringLabels: [...acc.stringLabels].sort((a, b) => a.localeCompare(b)),
      isGodaddyFocal: acc.isGodaddy || name === GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
      profileHref: applicantProfileHref(name),
    }))
    .sort(
      (a, b) =>
        Number(b.isGodaddyFocal) - Number(a.isGodaddyFocal)
        || b.applicationCount - a.applicationCount
        || a.label.localeCompare(b.label),
    );

  return {
    status: "available",
    reason: null,
    setId: set.setId,
    stringLabels: [...set.appliedForStrings],
    totalApplications: set.totalApplications,
    distinctApplicants: set.distinctApplicants,
    includesGodaddy: set.includesGodaddy,
    nodes,
    measure: "Official contention set co-membership (not commercial affiliation)",
    source: `Official initial contention set #${set.setId}`,
  };
}
