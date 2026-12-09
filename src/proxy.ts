/**
 * Narrow Next.js Proxy for gated forecast routes
 * (RIH-FCAST-05C / 07A / 07B / METHOD-02A / METHOD-02B).
 * - Gate off: hard HTTP 404 for detail/preview; bare /forecast passes through
 * - Gate on: validate catalog; missing label → hard 404; catalog error → hard 503
 * - Gate on + /forecast/preview → hard redirect to overview
 * - /forecast/adjusted* requires RIH_FORECAST_ADJUSTED_V2_PREVIEW=1
 * - /forecast/legacy* is the preserved Modern/Historic/Blend archive
 * - Reserved segments (legacy/adjusted/preview) are never extension labels
 */
import { NextResponse, type NextRequest } from "next/server";
import {
  buildForecastAdjustedV2DisabledHttpResponse,
  isForecastAdjustedV2PreviewEnabled,
} from "@/lib/forecast-adjusted-demand-v2-gate";
import {
  loadForecastCatalog,
  loadForecastLegacyArchiveCatalog,
} from "@/lib/forecast-catalog-server";
import {
  buildForecastCatalogUnavailableHttpResponse,
  buildForecastNotFoundHttpResponse,
} from "@/lib/forecast-http-response";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";
import {
  buildForecastRoutesDisabledHttpResponse,
  isForecastIntegratedCatalogEnabled,
} from "@/lib/forecast-publication-gate";
import {
  decodeForecastLabelParam,
  forecastLegacyOverviewHref,
  forecastOverviewHref,
  isExplicitLegacyModelQuery,
  isForecastReservedSegment,
} from "@/lib/forecast-routes";

function isForecastOverviewPath(pathname: string): boolean {
  return /\/forecast\/?$/.test(pathname);
}

function isForecastPreviewPath(pathname: string): boolean {
  return pathname.endsWith("/forecast/preview");
}

function isForecastAdjustedOverviewPath(pathname: string): boolean {
  return /\/forecast\/adjusted\/?$/.test(pathname);
}

function forecastAdjustedLabelFromPath(pathname: string): string | null {
  const match = pathname.match(/\/forecast\/adjusted\/([^/]+)\/?$/);
  if (!match?.[1]) return null;
  return decodeForecastLabelParam(match[1]);
}

function isForecastLegacyOverviewPath(pathname: string): boolean {
  return /\/forecast\/legacy\/?$/.test(pathname);
}

function forecastLegacyLabelFromPath(pathname: string): string | null {
  const match = pathname.match(/\/forecast\/legacy\/([^/]+)\/?$/);
  if (!match?.[1]) return null;
  return decodeForecastLabelParam(match[1]);
}

function forecastLabelFromPath(pathname: string): string | null {
  if (
    isForecastOverviewPath(pathname) ||
    isForecastPreviewPath(pathname) ||
    isForecastAdjustedOverviewPath(pathname) ||
    forecastAdjustedLabelFromPath(pathname) != null ||
    isForecastLegacyOverviewPath(pathname) ||
    forecastLegacyLabelFromPath(pathname) != null
  ) {
    return null;
  }
  const match = pathname.match(/\/forecast\/([^/]+)\/?$/);
  if (!match?.[1]) return null;
  const label = decodeForecastLabelParam(match[1]);
  if (!label || isForecastReservedSegment(label)) return null;
  return label;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const overview = isForecastOverviewPath(pathname);
  const preview = isForecastPreviewPath(pathname);
  const adjustedOverview = isForecastAdjustedOverviewPath(pathname);
  const adjustedLabel = forecastAdjustedLabelFromPath(pathname);
  const legacyOverview = isForecastLegacyOverviewPath(pathname);
  const legacyLabel = forecastLegacyLabelFromPath(pathname);
  const label = forecastLabelFromPath(pathname);

  if (adjustedOverview || adjustedLabel != null) {
    if (!isForecastAdjustedV2PreviewEnabled()) {
      return buildForecastAdjustedV2DisabledHttpResponse();
    }
  }

  if (!isForecastIntegratedCatalogEnabled()) {
    if (overview) return; // legacy /forecast fallback
    return buildForecastRoutesDisabledHttpResponse();
  }

  // Legacy archive routes validate against the immutable November catalog.
  if (legacyOverview || legacyLabel != null) {
    const legacyLoaded = await loadForecastLegacyArchiveCatalog();
    if (legacyLoaded.status === "error") {
      return buildForecastCatalogUnavailableHttpResponse(legacyLoaded.reason);
    }
    if (legacyLoaded.status !== "ok") {
      return buildForecastRoutesDisabledHttpResponse();
    }
    if (legacyLabel != null) {
      if (!legacyLabel || !legacyLoaded.catalog.labelSet.includes(legacyLabel)) {
        return buildForecastNotFoundHttpResponse();
      }
    }
    return;
  }

  const loaded = await loadForecastCatalog();
  if (loaded.status === "error") {
    return buildForecastCatalogUnavailableHttpResponse(loaded.reason);
  }
  if (loaded.status !== "ok") {
    if (overview) return;
    return buildForecastRoutesDisabledHttpResponse();
  }

  if (preview) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/\/forecast\/preview\/?$/, forecastOverviewHref());
    return NextResponse.redirect(url, 307);
  }

  // Under Adjusted V2 primary activation, explicit Modern/Historic/Blend model
  // query links on /forecast must not silently ignore the requested model.
  if (overview && isForecastPrimaryAdjustedV2() && isExplicitLegacyModelQuery(request.nextUrl.searchParams.get("model") ?? undefined)) {
    const model = request.nextUrl.searchParams.get("model");
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/\/forecast\/?$/, forecastLegacyOverviewHref());
    url.search = model ? `?model=${encodeURIComponent(model)}` : "";
    return NextResponse.redirect(url, 307);
  }

  if (adjustedLabel != null) {
    if (!adjustedLabel || !loaded.catalog.labelSet.includes(adjustedLabel)) {
      return buildForecastNotFoundHttpResponse();
    }
    return;
  }

  if (adjustedOverview) {
    return;
  }

  if (label != null) {
    if (!label || !loaded.catalog.labelSet.includes(label)) {
      return buildForecastNotFoundHttpResponse();
    }
  }
}

export const config = {
  matcher: [
    "/forecast",
    "/forecast/preview",
    "/forecast/adjusted",
    "/forecast/adjusted/:label",
    "/forecast/legacy",
    "/forecast/legacy/:label",
    "/forecast/:label",
    "/tools/registry-intelligence-hub/forecast",
    "/tools/registry-intelligence-hub/forecast/preview",
    "/tools/registry-intelligence-hub/forecast/adjusted",
    "/tools/registry-intelligence-hub/forecast/adjusted/:label",
    "/tools/registry-intelligence-hub/forecast/legacy",
    "/tools/registry-intelligence-hub/forecast/legacy/:label",
    "/tools/registry-intelligence-hub/forecast/:label",
  ],
};
