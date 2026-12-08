/**
 * Server glue for Experimental Adjusted Forecast V2.
 * Projects from the existing integrated catalog — never writes real-data-v1.
 *
 * Access modes:
 * - preview: RIH_FORECAST_ADJUSTED_V2_PREVIEW development gate
 * - primary: RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2 public activation
 */
import {
  buildAdjustedDemandV2Catalog,
  type ForecastAdjustedV2CatalogView,
} from "@/lib/forecast-adjusted-demand-v2";
import { isForecastAdjustedV2PreviewEnabled } from "@/lib/forecast-adjusted-demand-v2-gate";
import { loadForecastCatalog } from "@/lib/forecast-catalog-server";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";
import { isForecastRealDataCatalog } from "@/lib/forecast-real-data";

export type ForecastAdjustedV2Access = "preview" | "primary";

export type LoadForecastAdjustedV2Result =
  | { status: "ok"; catalog: ForecastAdjustedV2CatalogView; mode: string }
  | { status: "disabled" }
  | { status: "error"; reason: string };

function isAccessAllowed(
  access: ForecastAdjustedV2Access,
  env: NodeJS.ProcessEnv,
): boolean {
  if (access === "preview") return isForecastAdjustedV2PreviewEnabled(env);
  return isForecastPrimaryAdjustedV2(env);
}

export async function loadForecastAdjustedV2Catalog(options?: {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  /** Defaults to development preview access. */
  access?: ForecastAdjustedV2Access;
}): Promise<LoadForecastAdjustedV2Result> {
  const env = options?.env ?? process.env;
  const access = options?.access ?? "preview";
  if (!isAccessAllowed(access, env)) {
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
        "Adjusted V2 requires the SCD real-data forecast catalog; legacy example catalog is not supported.",
    };
  }

  return {
    status: "ok",
    catalog: buildAdjustedDemandV2Catalog(loaded.catalog),
    mode: loaded.mode,
  };
}
