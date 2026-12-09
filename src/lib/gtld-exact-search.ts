/**
 * Exact gTLD search across published 2026 proposed strings and Registry Market catalog.
 * Catalog membership only — no guessed TLD validity, no live DNS.
 */

import { normalizeForecastLabel } from "@/lib/forecast-routes";
import { marketTldHref } from "@/lib/market-baseline-ui";
import type { RegistryMarketOverviewModel } from "@/lib/market-baseline-ui";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";

export type GtldExactSearchHitKind = "proposed" | "existing";

export type GtldExactSearchHit = {
  kind: GtldExactSearchHitKind;
  normalizedLabel: string;
  displayLabel: string;
  href: string;
};

export type GtldExactSearchResult =
  | {
      status: "match";
      query: string;
      normalizedLabel: string;
      hits: GtldExactSearchHit[];
    }
  | {
      status: "absent";
      query: string;
      normalizedLabel: string;
      message: string;
    }
  | {
      status: "empty-query";
      query: string;
      message: string;
    }
  | {
      status: "catalog-unavailable";
      query: string;
      normalizedLabel: string;
      proposedAvailable: boolean;
      marketAvailable: boolean;
      message: string;
    };

export function normalizeGtldSearchQuery(raw: string): string {
  return normalizeForecastLabel(raw);
}

/** Exact applied-string research context — forces Explore exact-label mode. */
export function exploreExactLabelHref(normalizedLabel: string): string {
  const label = normalizeForecastLabel(normalizedLabel);
  const params = new URLSearchParams();
  params.set("exactLabel", label);
  params.set("q", label);
  return `/explore?${params.toString()}`;
}

function proposedLabels(document: RegistryApplicationsDocumentV2 | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!document) return map;
  for (const app of document.applications) {
    const label = app.appliedString?.label;
    if (!label) continue;
    const key = normalizeForecastLabel(label);
    if (!key || map.has(key)) continue;
    map.set(key, label.trim());
  }
  return map;
}

function marketLabels(
  market: RegistryMarketOverviewModel | null | undefined,
): Map<string, string> {
  const map = new Map<string, string>();
  if (!market || market.status !== "READY") return map;
  const rows = [
    ...market.currentPeriodRows,
    ...market.domainBaseRanking.map((r) => ({
      tldAsciiLabel: r.tldAsciiLabel,
      displayLabel: r.displayLabel,
    })),
  ];
  for (const row of rows) {
    const key = normalizeForecastLabel(row.tldAsciiLabel);
    if (!key || map.has(key)) continue;
    map.set(key, row.displayLabel?.replace(/^\./, "") ?? key);
  }
  return map;
}

/**
 * Exact-match search. Substring / prefix matches are intentionally excluded.
 */
export function searchExactGtld(input: {
  query: string;
  document: RegistryApplicationsDocumentV2 | null;
  marketOverview: RegistryMarketOverviewModel | null | undefined;
  /** When false, proposed catalog is treated as unavailable (unpublished / fail-closed). */
  proposedCatalogAvailable?: boolean;
}): GtldExactSearchResult {
  const raw = input.query ?? "";
  const normalizedLabel = normalizeGtldSearchQuery(raw);
  if (!normalizedLabel) {
    return {
      status: "empty-query",
      query: raw,
      message: "Enter a gTLD label such as hub or .app",
    };
  }

  const proposedAvailable = input.proposedCatalogAvailable !== false && input.document != null;
  const marketReady = input.marketOverview?.status === "READY";
  const proposed = proposedAvailable ? proposedLabels(input.document) : new Map<string, string>();
  const market = marketLabels(input.marketOverview);

  if (!proposedAvailable && !marketReady) {
    return {
      status: "catalog-unavailable",
      query: raw,
      normalizedLabel,
      proposedAvailable: false,
      marketAvailable: false,
      message:
        "Neither the 2026 application catalog nor the Registry Market catalog is available for exact-label lookup right now.",
    };
  }

  const hits: GtldExactSearchHit[] = [];
  if (proposed.has(normalizedLabel)) {
    const published = proposed.get(normalizedLabel)!;
    hits.push({
      kind: "proposed",
      normalizedLabel,
      displayLabel: `.${normalizeForecastLabel(published)}`,
      href: exploreExactLabelHref(normalizeForecastLabel(published)),
    });
  }
  if (market.has(normalizedLabel)) {
    hits.push({
      kind: "existing",
      normalizedLabel,
      displayLabel: `.${normalizedLabel}`,
      href: marketTldHref(normalizedLabel),
    });
  }

  if (hits.length > 0) {
    return {
      status: "match",
      query: raw,
      normalizedLabel,
      hits,
    };
  }

  if (!proposedAvailable || !marketReady) {
    const missing = [
      !proposedAvailable ? "2026 proposed-string catalog" : null,
      !marketReady ? "Registry Market catalog" : null,
    ]
      .filter(Boolean)
      .join(" and ");
    return {
      status: "catalog-unavailable",
      query: raw,
      normalizedLabel,
      proposedAvailable,
      marketAvailable: marketReady,
      message: `No exact match for .${normalizedLabel} in the available catalogs. Note: ${missing} unavailable — absence here is not proof the label is unknown everywhere.`,
    };
  }

  return {
    status: "absent",
    query: raw,
    normalizedLabel,
    message: `RIH has no exact match for .${normalizedLabel} in the published 2026 application strings or the Registry Market catalog.`,
  };
}
