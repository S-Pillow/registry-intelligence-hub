import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForecastOverviewContent } from "@/components/registry/forecast-overview-content";
import { loadForecastLegacyArchiveCatalog } from "@/lib/forecast-catalog-server";
import {
  isForecastRealDataCatalog,
  slimForecastRealDataCatalogForOverview,
} from "@/lib/forecast-real-data";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";
import {
  forecastOverviewHref,
  parseForecastModelParam,
} from "@/lib/forecast-routes";

export const metadata: Metadata = {
  title: "Legacy Forecast — Modern / Historic / Blend",
};

export const dynamic = "force-dynamic";

/**
 * Preserved Modern/Historic/Blend archive (METHOD-02B).
 * Always serves the earlier exploratory methodology for comparison.
 */
export default async function ForecastLegacyOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ model?: string | string[] }>;
}) {
  const loaded = await loadForecastLegacyArchiveCatalog();
  if (loaded.status !== "ok") notFound();

  const model = parseForecastModelParam((await searchParams).model);
  const catalog = isForecastRealDataCatalog(loaded.catalog)
    ? slimForecastRealDataCatalogForOverview(loaded.catalog, model)
    : loaded.catalog;

  const primaryIsV2 = isForecastPrimaryAdjustedV2();

  return (
    <ForecastOverviewContent
      catalog={catalog}
      initialModel={model}
      accessLabel="Legacy Forecast"
      archiveNotice="This Legacy Forecast preserves the earlier Modern / Historic / Blend exploratory methodology on the immutable November 7, 2026 ActiveDNS evidence for comparison. It is not the Adjusted V2 primary estimate."
      routeMode="legacy"
      companionNav={{
        href: forecastOverviewHref(),
        label: primaryIsV2
          ? "Back to primary Adjusted Forecast"
          : "Back to Forecast overview",
      }}
    />
  );
}
