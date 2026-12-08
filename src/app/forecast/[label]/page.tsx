import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForecastAdjustedV2DetailContent } from "@/components/registry/forecast-adjusted-v2-detail-content";
import { ForecastDetailContent } from "@/components/registry/forecast-detail-content";
import { loadForecastAdjustedV2Catalog } from "@/lib/forecast-adjusted-demand-v2-server";
import { loadForecastCatalog } from "@/lib/forecast-catalog-server";
import { findForecastStringView } from "@/lib/forecast-publication-candidate";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";
import {
  decodeForecastLabelParam,
  isForecastReservedSegment,
} from "@/lib/forecast-routes";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ label: string }>;
}): Promise<Metadata> {
  const { label: raw } = await params;
  const label = decodeForecastLabelParam(raw);
  return {
    title: label ? `.${label} — experimental forecast` : "Experimental forecast",
    robots: { index: false, follow: false },
  };
}

/**
 * Primary Forecast detail. Under Adjusted V2 activation, serves V2 detail for the
 * same extension label. Reserved segments are never treated as extensions.
 */
export default async function ForecastDetailPage({
  params,
}: {
  params: Promise<{ label: string }>;
}) {
  const { label: raw } = await params;
  const label = decodeForecastLabelParam(raw);
  if (!label || isForecastReservedSegment(label)) notFound();

  if (isForecastPrimaryAdjustedV2()) {
    const loaded = await loadForecastAdjustedV2Catalog({ access: "primary" });
    if (loaded.status !== "ok") notFound();
    const row = loaded.catalog.strings.find((entry) => entry.stringLabel === label);
    if (!row) notFound();
    return (
      <ForecastAdjustedV2DetailContent
        catalog={loaded.catalog}
        row={row}
        presentation="public"
      />
    );
  }

  const loaded = await loadForecastCatalog();
  if (loaded.status !== "ok") notFound();

  const row = findForecastStringView(loaded.catalog, label);
  if (!row) notFound();

  return <ForecastDetailContent catalog={loaded.catalog} row={row} />;
}
