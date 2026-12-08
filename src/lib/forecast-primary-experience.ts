/**
 * RIH-FCAST-METHOD-02B — Primary public Forecast experience selector.
 *
 * RIH_FORECAST_PRIMARY_EXPERIENCE:
 * - legacy (default): Modern / Historic / Blend on /forecast
 * - adjusted-v2: Adjusted V2 on /forecast; prior models at /forecast/legacy
 *
 * Independent of RIH_FORECAST_ADJUSTED_V2_PREVIEW (development preview only).
 * Does not bypass publication gates or SHA-pinned release verification.
 */

export const FORECAST_PRIMARY_EXPERIENCE_ENV = "RIH_FORECAST_PRIMARY_EXPERIENCE" as const;

export type ForecastPrimaryExperience = "legacy" | "adjusted-v2";

export function parseForecastPrimaryExperience(
  env: NodeJS.ProcessEnv = process.env,
): ForecastPrimaryExperience {
  const raw = (env[FORECAST_PRIMARY_EXPERIENCE_ENV] ?? "").trim().toLowerCase();
  if (raw === "adjusted-v2" || raw === "adjusted_v2" || raw === "v2") {
    return "adjusted-v2";
  }
  return "legacy";
}

export function isForecastPrimaryAdjustedV2(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return parseForecastPrimaryExperience(env) === "adjusted-v2";
}
