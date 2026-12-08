import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildAdjustedDemandV2Catalog } from "@/lib/forecast-adjusted-demand-v2";
import { isForecastAdjustedV2PreviewEnabled } from "@/lib/forecast-adjusted-demand-v2-gate";
import { loadForecastAdjustedV2Catalog } from "@/lib/forecast-adjusted-demand-v2-server";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";
import { loadForecastRealDataCatalog } from "@/lib/forecast-real-data-server";

const EXPECTED_ARTIFACT_SHA =
  "aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c";

const REAL_DATA_ARTIFACT_RELATIVE =
  ".data/registration-forecast/publication/experimental-registration-forecast-real-data-v1.json";

describe("METHOD-02B activation selectors and numerical regression", () => {
  it("keeps development preview independent from primary activation", () => {
    expect(
      isForecastAdjustedV2PreviewEnabled({
        NODE_ENV: "production",
        RIH_FORECAST_PUBLICATION_ENABLED: "1",
        RIH_FORECAST_PRIMARY_EXPERIENCE: "adjusted-v2",
      } as NodeJS.ProcessEnv),
    ).toBe(false);

    expect(
      isForecastPrimaryAdjustedV2({
        RIH_FORECAST_ADJUSTED_V2_PREVIEW: "1",
        NODE_ENV: "development",
        RIH_FORECAST_LOCAL_PREVIEW: "1",
      } as NodeJS.ProcessEnv),
    ).toBe(false);
  });

  it("loads V2 via primary access without enabling the preview flag", async () => {
    const artifactPath = join(process.cwd(), REAL_DATA_ARTIFACT_RELATIVE);
    expect(existsSync(artifactPath)).toBe(true);
    expect(createHash("sha256").update(readFileSync(artifactPath)).digest("hex")).toBe(
      EXPECTED_ARTIFACT_SHA,
    );

    const env = {
      NODE_ENV: "production",
      RIH_FORECAST_PUBLICATION_ENABLED: "1",
      RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v1",
      RIH_FORECAST_PRIMARY_EXPERIENCE: "adjusted-v2",
      RIH_FORECAST_LOCAL_PREVIEW: "0",
    } as NodeJS.ProcessEnv;

    const preview = await loadForecastAdjustedV2Catalog({
      access: "preview",
      env,
      cwd: process.cwd(),
    });
    expect(preview.status).toBe("disabled");

    const primary = await loadForecastAdjustedV2Catalog({
      access: "primary",
      env,
      cwd: process.cwd(),
    });
    expect(primary.status).toBe("ok");
    if (primary.status !== "ok") return;
    expect(primary.catalog.applicationCoverageSelectedCurrent).toBe(1126);
    expect(primary.catalog.title).toBe("Experimental Adjusted Forecast");
  });

  it("preserves METHOD-02A middle DUM values and closed-brand withhold", async () => {
    const loaded = await loadForecastRealDataCatalog({ cwd: process.cwd() });
    expect(loaded.status).toBe("ok");
    if (loaded.status !== "ok") return;

    const v2 = buildAdjustedDemandV2Catalog(loaded.catalog);
    expect(v2.strings.length).toBe(1126);
    expect(v2.applicationCoverageSelectedCurrent).toBe(1126);

    const by = new Map(v2.strings.map((row) => [row.stringLabel, row]));
    const expectMid = (label: string, mid: number) => {
      expect(by.get(label)?.estimatedDum?.middle).toBe(mid);
    };
    expectMid("hub", 32985);
    expectMid("lab", 30575);
    expectMid("ion", 25358);
    expectMid("ent", 10328);
    expectMid("age", 5849);
    expectMid("indigenous", 24);

    expect(by.get("ion")?.morphologicalRisk).toBe(true);
    expect(by.get("hub")?.morphologicalRisk).toBe(false);

    const brand = v2.strings.find((row) => row.confirmedClosedBrand);
    expect(brand).toBeTruthy();
    expect(brand!.estimatedDum).toBeNull();
    expect(brand!.adjustedDemand).toBeNull();

    const missing = v2.strings.find((row) => row.measuredDomainCount == null);
    if (missing) {
      expect(missing.status).toBe("demand_unavailable");
      expect(missing.estimatedDum).toBeNull();
    }
  });

  it("does not mutate the accepted real-data-v1 artifact SHA", () => {
    const artifactPath = join(
      process.cwd(),
      ".data/registration-forecast/publication/experimental-registration-forecast-real-data-v1.json",
    );
    const sha = createHash("sha256").update(readFileSync(artifactPath)).digest("hex");
    expect(sha).toBe(EXPECTED_ARTIFACT_SHA);
  });
});
