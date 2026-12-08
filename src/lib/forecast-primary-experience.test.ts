import { describe, expect, it } from "vitest";
import {
  isForecastPrimaryAdjustedV2,
  parseForecastPrimaryExperience,
} from "@/lib/forecast-primary-experience";

describe("forecast-primary-experience (METHOD-02B)", () => {
  it("defaults to legacy when unset or unrecognized", () => {
    expect(parseForecastPrimaryExperience({ NODE_ENV: "test" } as NodeJS.ProcessEnv)).toBe(
      "legacy",
    );
    expect(
      parseForecastPrimaryExperience({
        NODE_ENV: "test",
        RIH_FORECAST_PRIMARY_EXPERIENCE: "",
      } as NodeJS.ProcessEnv),
    ).toBe("legacy");
    expect(
      parseForecastPrimaryExperience({
        NODE_ENV: "production",
        RIH_FORECAST_PRIMARY_EXPERIENCE: "preview",
      } as NodeJS.ProcessEnv),
    ).toBe("legacy");
  });

  it("selects adjusted-v2 only for explicit values", () => {
    expect(
      parseForecastPrimaryExperience({
        NODE_ENV: "production",
        RIH_FORECAST_PRIMARY_EXPERIENCE: "adjusted-v2",
      } as NodeJS.ProcessEnv),
    ).toBe("adjusted-v2");
    expect(
      isForecastPrimaryAdjustedV2({
        NODE_ENV: "production",
        RIH_FORECAST_PRIMARY_EXPERIENCE: "adjusted-v2",
      } as NodeJS.ProcessEnv),
    ).toBe(true);
    expect(
      isForecastPrimaryAdjustedV2({
        RIH_FORECAST_ADJUSTED_V2_PREVIEW: "1",
        NODE_ENV: "development",
        RIH_FORECAST_LOCAL_PREVIEW: "1",
      } as NodeJS.ProcessEnv),
    ).toBe(false);
  });
});
