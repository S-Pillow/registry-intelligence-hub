import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForecastAdjustedV2OverviewContent } from "@/components/registry/forecast-adjusted-v2-overview-content";
import { ForecastOverviewContent } from "@/components/registry/forecast-overview-content";
import { RegistrationForecastContent } from "@/components/registry/registration-forecast-content";
import { loadForecastAdjustedV2Catalog } from "@/lib/forecast-adjusted-demand-v2-server";
import { loadForecastCatalog } from "@/lib/forecast-catalog-server";
import { loadHubRegistryData } from "@/lib/hub-registry-data-server";
import { loadPromotedClaimActualityState } from "@/lib/claim-actuality-server";
import {
  isForecastRealDataCatalog,
  slimForecastRealDataCatalogForOverview,
} from "@/lib/forecast-real-data";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";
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
 * Primary Forecast overview.
 * When RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2, serves Adjusted V2.
 * Otherwise serves Modern/Historic/Blend. Explicit ?model= redirects are handled in proxy.
 */
export default async function RegistrationForecastPage({
  searchParams,
}: {
  searchParams: Promise<{ model?: string | string[] }>;
}) {
  if (isForecastPrimaryAdjustedV2()) {
    const loaded = await loadForecastAdjustedV2Catalog({ access: "primary" });
    if (loaded.status === "error") {
      // Fail closed — do not silently substitute Modern/Historic/Blend.
      notFound();
    }
    if (loaded.status !== "ok") notFound();
    return (
      <ForecastAdjustedV2OverviewContent
        catalog={loaded.catalog}
        presentation="public"
      />
    );
  }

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
              : undefined
        }
      />
    );
  }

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
