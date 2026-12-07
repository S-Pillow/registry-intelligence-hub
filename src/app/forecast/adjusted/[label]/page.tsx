import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForecastAdjustedV2DetailContent } from "@/components/registry/forecast-adjusted-v2-detail-content";
import { loadForecastAdjustedV2Catalog } from "@/lib/forecast-adjusted-demand-v2-server";
import { decodeForecastLabelParam } from "@/lib/forecast-routes";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ label: string }>;
}): Promise<Metadata> {
  const label = decodeForecastLabelParam((await params).label);
  return {
    title: label
      ? `Experimental Adjusted Forecast — .${label}`
      : "Experimental Adjusted Forecast",
  };
}

export default async function ForecastAdjustedV2DetailPage({
  params,
}: {
  params: Promise<{ label: string }>;
}) {
  const label = decodeForecastLabelParam((await params).label);
  if (!label) notFound();

  const loaded = await loadForecastAdjustedV2Catalog();
  if (loaded.status !== "ok") notFound();

  const row = loaded.catalog.strings.find((entry) => entry.stringLabel === label);
  if (!row) notFound();

  return <ForecastAdjustedV2DetailContent catalog={loaded.catalog} row={row} />;
}
