/**
 * Compact Command Center catalog views — avoid shipping full Market / Org models
 * to the home route when only search + insight surfaces are needed.
 */

import type { RegistryMarketOverviewModel } from "@/lib/market-baseline-ui";
import { marketTldHref } from "@/lib/market-baseline-ui";
import type { OrganizationConcentrationModel } from "@/lib/organization-concentration";
import { normalizeForecastLabel } from "@/lib/forecast-routes";

export type CommandCenterMarketCatalogView = {
  status: RegistryMarketOverviewModel["status"];
  userMessage: string;
  sourceReportingPeriod: string | null;
  sourcePeriodLabel: string | null;
  sourceSystemLabel: string;
  publicationShaShort: string | null;
  /** Normalized ASCII labels present in the market catalog (exact search). */
  tldAsciiLabels: string[];
  topDomainBase: {
    tldAsciiLabel: string;
    displayLabel: string;
    href: string;
    totalDomains: number;
  } | null;
};

export type CommandCenterOrgConcentrationView = {
  available: true;
  confirmedApplications: number;
  unresolvedApplications: number;
  organizationSnapshotHash: string;
  topOrganizations: Array<{
    organizationName: string;
    applicationCount: number;
    shareOfConfirmedSubset: number;
    isGodaddy: boolean;
  }>;
  disclaimer: string;
} | {
  available: false;
  reason: string;
};

/** Build a search/insight-sized market view from the full overview model. */
export function buildCommandCenterMarketCatalogView(
  overview: RegistryMarketOverviewModel | null | undefined,
): CommandCenterMarketCatalogView | null {
  if (!overview) return null;
  if (overview.status !== "READY") {
    return {
      status: overview.status,
      userMessage: overview.userMessage,
      sourceReportingPeriod: overview.sourceReportingPeriod,
      sourcePeriodLabel: overview.sourcePeriodLabel,
      sourceSystemLabel: overview.sourceSystemLabel,
      publicationShaShort: overview.publicationShaShort,
      tldAsciiLabels: [],
      topDomainBase: null,
    };
  }

  const labels = new Set<string>();
  for (const row of overview.currentPeriodRows) {
    const key = normalizeForecastLabel(row.tldAsciiLabel);
    if (key) labels.add(key);
  }
  for (const row of overview.domainBaseRanking) {
    const key = normalizeForecastLabel(row.tldAsciiLabel);
    if (key) labels.add(key);
  }

  const top = overview.domainBaseRanking[0] ?? null;

  return {
    status: "READY",
    userMessage: overview.userMessage,
    sourceReportingPeriod: overview.sourceReportingPeriod,
    sourcePeriodLabel: overview.sourcePeriodLabel,
    sourceSystemLabel: overview.sourceSystemLabel,
    publicationShaShort: overview.publicationShaShort,
    tldAsciiLabels: [...labels].sort(),
    topDomainBase: top
      ? {
          tldAsciiLabel: top.tldAsciiLabel,
          displayLabel: top.displayLabel,
          href: top.href || marketTldHref(top.tldAsciiLabel),
          totalDomains: top.totalDomains,
        }
      : null,
  };
}

export function buildCommandCenterOrgConcentrationView(
  model: OrganizationConcentrationModel | null | undefined,
): CommandCenterOrgConcentrationView {
  if (!model) {
    return {
      available: false,
      reason:
        "Confirmed Organization resolution is unavailable for this session — applicant-level concentration remains valid.",
    };
  }

  const topOrganizations = model.organizations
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
    }));

  return {
    available: true,
    confirmedApplications: model.coverage.confirmedApplications,
    unresolvedApplications: model.coverage.unresolvedApplications,
    organizationSnapshotHash: model.coverage.organizationSnapshotHash,
    topOrganizations,
    disclaimer:
      "Confirmed Organization concentration covers the resolved subset only — not a census of the entire round. Unresolved mappings remain outside this ranking.",
  };
}

/** Adapt compact market view into the shape expected by exact gTLD search. */
export function marketOverviewFromCatalogView(
  view: CommandCenterMarketCatalogView | null | undefined,
): RegistryMarketOverviewModel | null {
  if (!view) return null;
  if (view.status !== "READY") {
    return {
      status: view.status,
      userMessage: view.userMessage,
      sourceReportingPeriod: view.sourceReportingPeriod,
      sourcePeriodLabel: view.sourcePeriodLabel,
      sourceSystemLabel: view.sourceSystemLabel,
      publicationContentSha256: null,
      publicationShaShort: view.publicationShaShort,
      coverage: null,
      domainBaseRanking: [],
      monthOverMonthGrowthRanking: [],
      currentPeriodRows: [],
    };
  }
  return {
    status: "READY",
    userMessage: view.userMessage,
    sourceReportingPeriod: view.sourceReportingPeriod,
    sourcePeriodLabel: view.sourcePeriodLabel,
    sourceSystemLabel: view.sourceSystemLabel,
    publicationContentSha256: null,
    publicationShaShort: view.publicationShaShort,
    coverage: {
      tldCountInPublication: view.tldAsciiLabels.length,
      availableAtSourcePeriod: view.tldAsciiLabels.length,
      missingAtSourcePeriod: 0,
    },
    domainBaseRanking: view.topDomainBase
      ? [
          {
            rank: 1,
            tldAsciiLabel: view.topDomainBase.tldAsciiLabel,
            displayLabel: view.topDomainBase.displayLabel,
            href: view.topDomainBase.href,
            totalDomains: view.topDomainBase.totalDomains,
            monthOverMonthGrowth: null,
          },
        ]
      : [],
    monthOverMonthGrowthRanking: [],
    currentPeriodRows: view.tldAsciiLabels.map((tld) => ({
      tldAsciiLabel: tld,
      displayLabel: `.${tld}`,
      href: marketTldHref(tld),
      availability: "AVAILABLE" as const,
      dataStateLabel: "Available" as const,
      totalDomains: null,
      monthOverMonthGrowth: null,
      yearOverYearGrowth: null,
      registrarBreadth: null,
      topRegistrarShare: null,
    })),
  };
}
