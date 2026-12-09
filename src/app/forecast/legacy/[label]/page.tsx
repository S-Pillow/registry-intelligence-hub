import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForecastDetailContent } from "@/components/registry/forecast-detail-content";
import { loadForecastLegacyArchiveCatalog } from "@/lib/forecast-catalog-server";
import { findForecastStringView } from "@/lib/forecast-publication-candidate";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";
import {
  decodeForecastLabelParam,
  forecastDetailHref,
  forecastLegacyOverviewHref,
  forecastOverviewHref,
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
    title: label
      ? `.${label} — Legacy Forecast`
      : "Legacy Forecast",
    robots: { index: false, follow: false },
  };
}

export default async function ForecastLegacyDetailPage({
  params,
}: {
  params: Promise<{ label: string }>;
}) {
  const { label: raw } = await params;
  const label = decodeForecastLabelParam(raw);
  if (!label || isForecastReservedSegment(label)) notFound();

  const loaded = await loadForecastLegacyArchiveCatalog();
  if (loaded.status !== "ok") notFound();

  const row = findForecastStringView(loaded.catalog, label);
  if (!row) notFound();

  const primaryIsV2 = isForecastPrimaryAdjustedV2();

  return (
    <ForecastDetailContent
      catalog={loaded.catalog}
      row={row}
      experienceLabel="Legacy Forecast"
      overviewHref={forecastLegacyOverviewHref()}
      companionHref={
        primaryIsV2 ? forecastDetailHref(label) : forecastOverviewHref()
      }
      companionLabel={
        primaryIsV2
          ? "Open primary Adjusted Forecast detail"
          : "Back to Forecast overview"
      }
    />
  );
}