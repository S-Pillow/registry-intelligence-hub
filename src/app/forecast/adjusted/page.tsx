import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForecastAdjustedV2OverviewContent } from "@/components/registry/forecast-adjusted-v2-overview-content";
import { loadForecastAdjustedV2Catalog } from "@/lib/forecast-adjusted-demand-v2-server";

export const metadata: Metadata = {
  title: "Experimental Adjusted Forecast — 2026",
};

export const dynamic = "force-dynamic";

export default async function ForecastAdjustedV2OverviewPage() {
  const loaded = await loadForecastAdjustedV2Catalog();
  if (loaded.status !== "ok") notFound();
  return <ForecastAdjustedV2OverviewContent catalog={loaded.catalog} />;
}
