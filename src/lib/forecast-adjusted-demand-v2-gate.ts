/**
 * RIH-FCAST-METHOD-02A — Explicit gate for Experimental Adjusted Forecast V2 preview.
 * Defaults off. Never publishes V2 as the production Forecast selector/artifact.
 */

import { isForecastIntegratedCatalogEnabled } from "@/lib/forecast-publication-gate";

/**
 * True only when the operator explicitly sets RIH_FORECAST_ADJUSTED_V2_PREVIEW=1
 * and an integrated forecast catalog is already available (local preview or
 * publication gate). Production remains on real-data-v1 Modern/Historic/Blend.
 */
export function isForecastAdjustedV2PreviewEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return (
    env.RIH_FORECAST_ADJUSTED_V2_PREVIEW === "1" &&
    isForecastIntegratedCatalogEnabled(env)
  );
}

export function buildForecastAdjustedV2DisabledHttpResponse(): Response {
  return new Response(
    "Not Found\n\nExperimental Adjusted Forecast preview is unavailable.\n",
    {
      status: 404,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "x-robots-tag": "noindex",
        "cache-control": "private, no-store",
      },
    },
  );
}
