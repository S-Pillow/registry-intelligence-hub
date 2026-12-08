/**
 * Centralized experimental forecast route builders (RIH-FCAST-06).
 * App-router paths only — Next.js applies basePath automatically for Link/router.
 */

/** Normalize a proposed extension for routing/lookup: trim, lowercase, strip leading dots. */
export function normalizeForecastLabel(raw: string): string {
  return raw.trim().toLowerCase().replace(/^\.+/, "");
}

/** Encode a normalized label for a path segment (preserves xn-- IDN A-labels). */
export function encodeForecastLabelParam(label: string): string {
  const normalized = normalizeForecastLabel(label);
  return encodeURIComponent(normalized);
}

export function decodeForecastLabelParam(param: string): string {
  try {
    return normalizeForecastLabel(decodeURIComponent(param));
  } catch {
    return normalizeForecastLabel(param);
  }
}

/** Reserved first path segments under /forecast that are never extension labels. */
export const FORECAST_RESERVED_SEGMENTS = [
  "preview",
  "adjusted",
  "legacy",
] as const;

export function isForecastReservedSegment(segment: string): boolean {
  const normalized = normalizeForecastLabel(segment);
  return (FORECAST_RESERVED_SEGMENTS as readonly string[]).includes(normalized);
}

/** Overview browse/search surface. Optional model selects Historic/Modern/Blend rankings. */
export function forecastOverviewHref(options?: {
  model?: "modern" | "historic" | "blend";
}): string {
  const model = options?.model;
  if (!model || model === "modern") return "/forecast";
  return `/forecast?model=${model}`;
}

/** Preserved Modern/Historic/Blend archive (METHOD-02B). */
export function forecastLegacyOverviewHref(options?: {
  model?: "modern" | "historic" | "blend";
}): string {
  const model = options?.model;
  if (!model || model === "modern") return "/forecast/legacy";
  return `/forecast/legacy?model=${model}`;
}

export function parseForecastModelParam(
  raw: string | string[] | undefined,
): "modern" | "historic" | "blend" {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "historic" || value === "blend" || value === "modern") return value;
  return "modern";
}

/** True when a model query explicitly requests a non-default legacy ranking tab. */
export function isExplicitLegacyModelQuery(
  raw: string | string[] | undefined,
): boolean {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === "historic" || value === "blend" || value === "modern";
}

/** Per-extension experimental forecast detail (primary experience route). */
export function forecastDetailHref(label: string): string | null {
  const normalized = normalizeForecastLabel(label);
  if (!normalized || isForecastReservedSegment(normalized)) return null;
  return `/forecast/${encodeForecastLabelParam(normalized)}`;
}

/** Per-extension Legacy Forecast detail (Modern/Historic/Blend archive). */
export function forecastLegacyDetailHref(label: string): string | null {
  const normalized = normalizeForecastLabel(label);
  if (!normalized || isForecastReservedSegment(normalized)) return null;
  return `/forecast/legacy/${encodeForecastLabelParam(normalized)}`;
}

/** Legacy local-preview path; redirects to overview when the gated experience is on. */
export function forecastLocalPreviewHref(): string {
  return "/forecast/preview";
}

/** Gated Experimental Adjusted Forecast V2 overview (METHOD-02A development preview). */
export function forecastAdjustedV2Href(): string {
  return "/forecast/adjusted";
}

/** Gated Experimental Adjusted Forecast V2 detail (development preview). */
export function forecastAdjustedV2DetailHref(label: string): string | null {
  const normalized = normalizeForecastLabel(label);
  if (!normalized || isForecastReservedSegment(normalized)) return null;
  return `/forecast/adjusted/${encodeForecastLabelParam(normalized)}`;
}

export function isForecastAdjustedV2Path(pathname: string): boolean {
  const cleaned = pathname.replace(/\/+$/, "");
  const parts = cleaned.split("/").filter(Boolean);
  const idx = parts.lastIndexOf("forecast");
  if (idx < 0) return false;
  const rest = parts.slice(idx + 1);
  return rest[0] === "adjusted";
}

export function isForecastLegacyPath(pathname: string): boolean {
  const cleaned = pathname.replace(/\/+$/, "");
  const parts = cleaned.split("/").filter(Boolean);
  const idx = parts.lastIndexOf("forecast");
  if (idx < 0) return false;
  const rest = parts.slice(idx + 1);
  return rest[0] === "legacy";
}

export function isForecastDetailPath(pathname: string): boolean {
  const cleaned = pathname.replace(/\/+$/, "");
  const parts = cleaned.split("/").filter(Boolean);
  // With or without basePath prefix
  const idx = parts.lastIndexOf("forecast");
  if (idx < 0) return false;
  const rest = parts.slice(idx + 1);
  return rest.length === 1 && !isForecastReservedSegment(rest[0]!);
}
