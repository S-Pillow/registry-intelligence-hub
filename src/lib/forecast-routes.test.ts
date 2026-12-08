import { describe, expect, it } from "vitest";
import {
  decodeForecastLabelParam,
  encodeForecastLabelParam,
  forecastAdjustedV2DetailHref,
  forecastAdjustedV2Href,
  forecastDetailHref,
  forecastLegacyDetailHref,
  forecastLegacyOverviewHref,
  forecastOverviewHref,
  isExplicitLegacyModelQuery,
  isForecastAdjustedV2Path,
  isForecastDetailPath,
  isForecastLegacyPath,
  isForecastReservedSegment,
  normalizeForecastLabel,
} from "@/lib/forecast-routes";

describe("forecast routes", () => {
  it("normalizes labels with or without a leading dot", () => {
    expect(normalizeForecastLabel(".WDO")).toBe("wdo");
    expect(normalizeForecastLabel("agt")).toBe("agt");
  });

  it("builds exact string detail hrefs", () => {
    expect(forecastOverviewHref()).toBe("/forecast");
    expect(forecastDetailHref(".agt")).toBe("/forecast/agt");
    expect(forecastDetailHref("")).toBeNull();
    expect(forecastDetailHref("legacy")).toBeNull();
    expect(decodeForecastLabelParam(encodeForecastLabelParam("xn--io0a7i"))).toBe("xn--io0a7i");
  });

  it("keeps original and replacement labels as distinct destinations", () => {
    expect(forecastDetailHref("agt")).toBe("/forecast/agt");
    expect(forecastDetailHref("master")).toBe("/forecast/master");
    expect(forecastDetailHref("agt")).not.toBe(forecastDetailHref("master"));
  });

  it("exposes gated Adjusted V2 routes without colliding with detail labels", () => {
    expect(forecastAdjustedV2Href()).toBe("/forecast/adjusted");
    expect(forecastAdjustedV2DetailHref(".ion")).toBe("/forecast/adjusted/ion");
    expect(isForecastAdjustedV2Path("/forecast/adjusted")).toBe(true);
    expect(isForecastAdjustedV2Path("/tools/registry-intelligence-hub/forecast/adjusted/ion")).toBe(
      true,
    );
    expect(isForecastDetailPath("/forecast/adjusted")).toBe(false);
    expect(isForecastDetailPath("/forecast/ion")).toBe(true);
  });

  it("exposes Legacy Forecast archive routes without treating legacy as a label", () => {
    expect(forecastLegacyOverviewHref()).toBe("/forecast/legacy");
    expect(forecastLegacyOverviewHref({ model: "historic" })).toBe(
      "/forecast/legacy?model=historic",
    );
    expect(forecastLegacyDetailHref("hub")).toBe("/forecast/legacy/hub");
    expect(isForecastLegacyPath("/forecast/legacy")).toBe(true);
    expect(isForecastLegacyPath("/tools/registry-intelligence-hub/forecast/legacy/ion")).toBe(
      true,
    );
    expect(isForecastDetailPath("/forecast/legacy")).toBe(false);
    expect(isForecastReservedSegment("legacy")).toBe(true);
    expect(isExplicitLegacyModelQuery("historic")).toBe(true);
    expect(isExplicitLegacyModelQuery(undefined)).toBe(false);
  });
});
