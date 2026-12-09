/**
 * Deterministic Command Center Observatory derived metrics (VI-03).
 * Uses accepted publication rows and official overlays — no alternate engines.
 */

import type { CommandCenterIntelligenceV2 } from "@/lib/command-center-intelligence-v2";
import type { CommandCenterOrgConcentrationView } from "@/lib/command-center-catalog-views";
import type { OrganizationConcentrationModel } from "@/lib/organization-concentration";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";

export type ApplicantConcentrationRow = {
  applicant: string;
  applicationCount: number;
  shareOfRepresented: number;
  rank: number;
};

export type ApplicantConcentrationMetrics = {
  representedApplicationCount: number;
  distinctApplicants: number;
  ranked: ApplicantConcentrationRow[];
  topFiveShare: number;
  topTenShare: number;
  /** Herfindahl–Hirschman Index on full eligible applicant distribution. */
  hhi: number;
  measure: string;
  unit: string;
  denominatorLabel: string;
  source: string;
};

export type ContentionExposureMetrics =
  | {
      status: "available";
      applicationsInContention: number;
      representedApplicationCount: number;
      share: number;
      measure: string;
      unit: string;
      source: string;
    }
  | {
      status: "unavailable";
      reason: string;
    };

export type ObservatoryCompetitiveMetrics = {
  applicantConcentration: ApplicantConcentrationMetrics | null;
  contentionExposure: ContentionExposureMetrics;
  godaddyFootprint: {
    setsTouched: number | null;
    officialSetCount: number | null;
    share: number | null;
    interpretation: string | null;
  };
  organizationConcentration: {
    available: boolean;
    topOrganizations: Array<{
      organizationName: string;
      applicationCount: number;
      shareOfConfirmedSubset: number;
      isGodaddy: boolean;
    }>;
    confirmedApplications: number | null;
    unresolvedApplications: number | null;
    organizationSnapshotHash: string | null;
    disclaimer: string;
    unavailableReason: string | null;
  };
};

function roundShare(n: number): number {
  return Math.round(n * 10000) / 10000;
}

/** Coverage percent without rounding up to a false complete figure. */
export function formatCoveragePercent(observed: number, official: number): string {
  if (official <= 0) return "—";
  const pct = (observed / official) * 100;
  if (pct >= 99.995 && observed < official) {
    return `${pct.toFixed(3)}%`;
  }
  return `${pct.toFixed(2)}%`;
}

/**
 * Applicant-level concentration over eligible represented application rows.
 * HHI = 10,000 × Σ (count_i / N)² across the full applicant distribution.
 */
export function buildApplicantConcentration(
  document: RegistryApplicationsDocumentV2,
): ApplicantConcentrationMetrics | null {
  const apps = document.applications;
  const n = apps.length;
  if (n <= 0) return null;

  const counts = new Map<string, number>();
  for (const app of apps) {
    const key = app.applicant?.trim() || "(unnamed applicant)";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const rankedRaw = [...counts.entries()]
    .map(([applicant, applicationCount]) => ({
      applicant,
      applicationCount,
      shareOfRepresented: applicationCount / n,
    }))
    .sort(
      (a, b) =>
        b.applicationCount - a.applicationCount ||
        a.applicant.localeCompare(b.applicant),
    );

  const ranked: ApplicantConcentrationRow[] = rankedRaw.map((row, index) => ({
    ...row,
    shareOfRepresented: roundShare(row.shareOfRepresented),
    rank: index + 1,
  }));

  const topFiveShare = roundShare(
    ranked.slice(0, 5).reduce((sum, row) => sum + row.applicationCount, 0) / n,
  );
  const topTenShare = roundShare(
    ranked.slice(0, 10).reduce((sum, row) => sum + row.applicationCount, 0) / n,
  );

  let hhiSum = 0;
  for (const count of counts.values()) {
    const share = count / n;
    hhiSum += share * share;
  }
  const hhi = Math.round(10000 * hhiSum * 100) / 100;

  return {
    representedApplicationCount: n,
    distinctApplicants: counts.size,
    ranked,
    topFiveShare,
    topTenShare,
    hhi,
    measure: "Applicant application concentration",
    unit: "applications / represented application rows",
    denominatorLabel: "eligible represented application rows",
    source: "Represented application rows — Applicant legal names as published",
  };
}

/**
 * Distinct represented applications belonging to ≥1 official initial contention set.
 * Deduplicates by applicationId. Does not use membership-events / applications.
 */
export function buildContentionExposure(
  document: RegistryApplicationsDocumentV2,
  intelligence: CommandCenterIntelligenceV2,
): ContentionExposureMetrics {
  if (intelligence.competitiveStructure.status !== "available") {
    return {
      status: "unavailable",
      reason:
        intelligence.competitiveStructure.status === "unavailable"
          ? intelligence.competitiveStructure.reason
          : "Official initial contention overlay is unavailable.",
    };
  }
  if (document.contentionOverlay.status !== "available") {
    return {
      status: "unavailable",
      reason: document.contentionOverlay.reason ?? "Contention overlay unavailable.",
    };
  }

  const represented = document.applications.length;
  if (represented <= 0) {
    return { status: "unavailable", reason: "No represented application rows." };
  }

  const inContention = new Set<string>();
  for (const app of document.applications) {
    const oc = app.officialContention;
    if (oc?.membershipPresent && oc.officialContentionSetIds.length > 0) {
      inContention.add(app.applicationId);
    }
  }

  return {
    status: "available",
    applicationsInContention: inContention.size,
    representedApplicationCount: represented,
    share: roundShare(inContention.size / represented),
    measure: "Share of represented applications in ≥1 official initial contention set",
    unit: "distinct applications / represented application rows",
    source: "Official initial contention overlay joined to represented application rows",
  };
}

function orgConcentrationFromInputs(input: {
  organizationConcentrationView?: CommandCenterOrgConcentrationView | null;
  organizationConcentration?: OrganizationConcentrationModel | null;
}): ObservatoryCompetitiveMetrics["organizationConcentration"] {
  const view = input.organizationConcentrationView;
  if (view) {
    if (!view.available) {
      return {
        available: false,
        topOrganizations: [],
        confirmedApplications: null,
        unresolvedApplications: null,
        organizationSnapshotHash: null,
        disclaimer: view.reason,
        unavailableReason: view.reason,
      };
    }
    return {
      available: true,
      topOrganizations: view.topOrganizations,
      confirmedApplications: view.confirmedApplications,
      unresolvedApplications: view.unresolvedApplications,
      organizationSnapshotHash: view.organizationSnapshotHash,
      disclaimer: view.disclaimer,
      unavailableReason: null,
    };
  }

  const orgModel = input.organizationConcentration ?? null;
  if (!orgModel) {
    return {
      available: false,
      topOrganizations: [],
      confirmedApplications: null,
      unresolvedApplications: null,
      organizationSnapshotHash: null,
      disclaimer:
        "Confirmed Organization resolution is unavailable for this session — applicant-level concentration remains valid.",
      unavailableReason: "Organization resolution model not supplied.",
    };
  }

  return {
    available: true,
    topOrganizations: orgModel.organizations
      .slice()
      .sort(
        (a, b) =>
          a.rankByApplications - b.rankByApplications ||
          a.organizationName.localeCompare(b.organizationName),
      )
      .slice(0, 5)
      .map((row) => ({
        organizationName: row.organizationName,
        applicationCount: row.applicationCount,
        shareOfConfirmedSubset: row.applicationShareOfConfirmedSubset,
        isGodaddy: row.isGodaddyOrganization,
      })),
    confirmedApplications: orgModel.coverage.confirmedApplications,
    unresolvedApplications: orgModel.coverage.unresolvedApplications,
    organizationSnapshotHash: orgModel.coverage.organizationSnapshotHash,
    disclaimer:
      "Confirmed Organization concentration covers the resolved subset only — not a census of the entire round. Unresolved mappings remain outside this ranking.",
    unavailableReason: null,
  };
}

export function buildObservatoryCompetitiveMetrics(input: {
  document: RegistryApplicationsDocumentV2;
  intelligence: CommandCenterIntelligenceV2;
  godaddyUniqueContentionSets: number | null;
  organizationConcentration?: OrganizationConcentrationModel | null;
  organizationConcentrationView?: CommandCenterOrgConcentrationView | null;
}): ObservatoryCompetitiveMetrics {
  const { document, intelligence, godaddyUniqueContentionSets } = input;

  const setCount =
    intelligence.competitiveStructure.status === "available"
      ? intelligence.competitiveStructure.setCount
      : null;
  const godaddyShare =
    godaddyUniqueContentionSets != null && setCount != null && setCount > 0
      ? roundShare(godaddyUniqueContentionSets / setCount)
      : null;

  return {
    applicantConcentration: buildApplicantConcentration(document),
    contentionExposure: buildContentionExposure(document, intelligence),
    godaddyFootprint: {
      setsTouched: godaddyUniqueContentionSets,
      officialSetCount: setCount,
      share: godaddyShare,
      interpretation:
        godaddyShare != null && godaddyUniqueContentionSets != null && setCount != null
          ? `GoDaddy Registry Services touches ${godaddyUniqueContentionSets.toLocaleString("en-US")} of ${setCount.toLocaleString("en-US")} official initial contention sets (${(godaddyShare * 100).toFixed(1)}% of sets). This is competitive footprint, not award probability.`
          : null,
    },
    organizationConcentration: orgConcentrationFromInputs(input),
  };
}
