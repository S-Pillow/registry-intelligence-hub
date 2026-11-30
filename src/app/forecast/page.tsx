import type { Metadata } from "next";
import { ForecastOverviewContent } from "@/components/registry/forecast-overview-content";
import { RegistrationForecastContent } from "@/components/registry/registration-forecast-content";
import { loadForecastCatalog } from "@/lib/forecast-catalog-server";
import { loadHubRegistryData } from "@/lib/hub-registry-data-server";
import { loadPromotedClaimActualityState } from "@/lib/claim-actuality-server";
import {
  isForecastRealDataCatalog,
  slimForecastRealDataCatalogForOverview,
} from "@/lib/forecast-real-data";
import { parseForecastModelParam } from "@/lib/forecast-routes";
import {
  buildExampleForecastRows,
  defaultUnavailableSuffixDemandEvidence,
} from "@/lib/registration-forecast";

export const metadata: Metadata = {
  title: "Experimental Registration Forecast — 2026",
};

export const dynamic = "force-dynamic";

/**
 * Overview / legacy fallback.
 * When the integrated catalog gate is on but the release artifact is missing/corrupt,
 * `src/proxy.ts` returns HTTP 503 before this page renders.
 */
export default async function RegistrationForecastPage({
  searchParams,
}: {
  searchParams: Promise<{ model?: string | string[] }>;
}) {
  const loaded = await loadForecastCatalog();
  if (loaded.status === "ok") {
    const model = parseForecastModelParam((await searchParams).model);
    const catalog = isForecastRealDataCatalog(loaded.catalog)
      ? slimForecastRealDataCatalogForOverview(loaded.catalog, model)
      : loaded.catalog;
    return (
      <ForecastOverviewContent
        catalog={catalog}
        initialModel={model}
        accessLabel={
          loaded.mode === "real-data"
            ? "SCD real-data preview"
            : loaded.mode === "local-preview"
              ? "Local development preview"
              : undefined // production-release / production-real-data: no preview banner
        }
      />
    );
  }

  // Publication/local gates disabled (or proxy already failed closed) — legacy fallback.
  const claim = await loadPromotedClaimActualityState();
  const registry = await loadHubRegistryData(claim);
  const demandEvidence = defaultUnavailableSuffixDemandEvidence();

  if (registry.status !== "ok" || !registry.documentV2) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8" data-testid="forecast-unavailable">
        <h1 className="text-xl font-bold">Registration forecast unavailable</h1>
        <p className="mt-2 text-sm text-slate-700">
          Active 2026 application data is required to select representative forecast strings.
        </p>
        <p className="mt-2 text-sm text-slate-700">
          {demandEvidence.status === "unavailable" ? demandEvidence.blocker : demandEvidence.coverageNote}
        </p>
      </main>
    );
  }

  const rows = buildExampleForecastRows(registry.documentV2, null, demandEvidence);

  return (
    <RegistrationForecastContent
      rows={rows}
      demandEvidence={demandEvidence}
      applicationSnapshotId={registry.documentV2.snapshotId}
    />
  );
}
