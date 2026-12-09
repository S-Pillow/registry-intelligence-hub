/**
 * Server composition for VI-04 GoDaddy Portfolio Intelligence.
 */

import { loadPromotedClaimActualityState } from "@/lib/claim-actuality-server";
import { loadHubRegistryData } from "@/lib/hub-registry-data-server";
import {
  loadOrganizationResolutionSnapshot,
  loadParticipantOverlays,
} from "@/lib/participant-intelligence-server";
import { loadEvaluatedMainRspArtifact } from "@/lib/icann-evaluated-rsp";
import { loadOrganizationConcentrationModel } from "@/lib/organization-concentration-server";
import { loadOrganizationContentionPairModel } from "@/lib/organization-contention-pairs-server";
import { loadForecastAdjustedV2Catalog } from "@/lib/forecast-adjusted-demand-v2-server";
import { loadChangeIntelPresentationFeed } from "@/change-intel/load-feed-server";
import {
  buildGodaddyPortfolioViewModel,
  type GodaddyPortfolioViewModel,
} from "@/lib/godaddy-portfolio-intelligence";

export type LoadGodaddyPortfolioResult =
  | { status: "ok"; model: GodaddyPortfolioViewModel }
  | { status: "unavailable"; reason: string };

export async function loadGodaddyPortfolioViewModel(): Promise<LoadGodaddyPortfolioResult> {
  try {
    const claim = await loadPromotedClaimActualityState();
    const [
      registry,
      overlays,
      organizationSnapshot,
      organizationConcentration,
      organizationContentionPairs,
      forecastResult,
      changeFeed,
    ] = await Promise.all([
      loadHubRegistryData(claim),
      loadParticipantOverlays(),
      loadOrganizationResolutionSnapshot().catch(() => null),
      loadOrganizationConcentrationModel().catch(() => null),
      loadOrganizationContentionPairModel().catch(() => null),
      loadForecastAdjustedV2Catalog({ access: "primary" }).catch(
        () => ({ status: "disabled" as const }),
      ),
      loadChangeIntelPresentationFeed().catch(() => ({ initialized: false as const })),
    ]);

    if (registry.status !== "ok" || !registry.documentV2) {
      return {
        status: "unavailable",
        reason:
          "Active 2026 application publication is required to build GoDaddy Portfolio Intelligence.",
      };
    }

    const forecastCatalog =
      forecastResult.status === "ok" ? forecastResult.catalog : null;

    const officialSetCount =
      registry.documentV2.contentionOverlay.status === "available"
        ? registry.documentV2.contentionOverlay.officialContentionSetCount
        : organizationConcentration?.coverage.officialContentionSets ?? null;

    const model = buildGodaddyPortfolioViewModel({
      document: registry.documentV2,
      overlays,
      rspArtifact: loadEvaluatedMainRspArtifact(),
      organizationSnapshot,
      organizationConcentration,
      organizationContentionPairs,
      forecastCatalog,
      changeFeed,
      officialContentionSetCount: officialSetCount,
    });

    return { status: "ok", model };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { status: "unavailable", reason: message };
  }
}
