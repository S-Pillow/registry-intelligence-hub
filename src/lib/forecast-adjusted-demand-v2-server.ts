/**
 * Server glue for Experimental Adjusted Forecast V2 preview.
 * Projects from the existing integrated catalog — never writes real-data-v1.
 */
import {
  buildAdjustedDemandV2Catalog,
  type ForecastAdjustedV2CatalogView,
} from "@/lib/forecast-adjusted-demand-v2";
import { isForecastAdjustedV2PreviewEnabled } from "@/lib/forecast-adjusted-demand-v2-gate";
import { loadForecastCatalog } from "@/lib/forecast-catalog-server";
import { isForecastRealDataCatalog } from "@/lib/forecast-real-data";

export type LoadForecastAdjustedV2Result =
  | { status: "ok"; catalog: ForecastAdjustedV2CatalogView; mode: string }
  | { status: "disabled" }
  | { status: "error"; reason: string };

export async function loadForecastAdjustedV2Catalog(options?: {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
}): Promise<LoadForecastAdjustedV2Result> {
  const env = options?.env ?? process.env;
  if (!isForecastAdjustedV2PreviewEnabled(env)) {
    return { status: "disabled" };
  }

  const loaded = await loadForecastCatalog({ cwd: options?.cwd, env });
  if (loaded.status === "disabled") return { status: "disabled" };
  if (loaded.status === "error") {
    return { status: "error", reason: loaded.reason };
  }
  if (!isForecastRealDataCatalog(loaded.catalog)) {
    return {
      status: "error",
      reason:
        "Adjusted V2 preview requires the SCD real-data forecast catalog; legacy example catalog is not supported.",
    };
  }

  return {
    status: "ok",
    catalog: buildAdjustedDemandV2Catalog(loaded.catalog),
    mode: loaded.mode,
  };
}
