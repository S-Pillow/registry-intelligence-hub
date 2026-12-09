import { createHash } from "node:crypto";
import { copyFile, mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isForecastAdjustedV2PreviewEnabled } from "@/lib/forecast-adjusted-demand-v2-gate";
import { loadForecastAdjustedV2Catalog } from "@/lib/forecast-adjusted-demand-v2-server";
import {
  loadForecastCatalog,
  loadForecastLegacyArchiveCatalog,
} from "@/lib/forecast-catalog-server";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";
import {
  FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
  parseForecastPublicationReleaseSelector,
  resolveForecastPublicationArtifactPathForSelector,
} from "@/lib/forecast-real-data-release";
import {
  FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_EXPECTED_SHA256,
  FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_RELATIVE_PATH,
  FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_EXPECTED_SHA256,
  FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_FILENAME,
  FORECAST_REAL_DATA_V2_RELEASE_ID,
  FORECAST_REAL_DATA_V2_SNAPSHOT_DATE,
  FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256,
  isDecemberRealDataV2Evidence,
  isForecastRealDataV2ReleaseArtifact,
} from "@/lib/forecast-real-data-v2-release";
import { isForecastRealDataCatalog } from "@/lib/forecast-real-data";

const NOVEMBER_ARTIFACT =
  ".data/registration-forecast/publication/experimental-registration-forecast-real-data-v1.json";
const DECEMBER_FIXTURE_ARTIFACT = path.join(
  "src/lib/fixtures/forecast-real-data-04",
  FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_FILENAME,
);

const DECEMBER_MIDDLES: Record<string, number> = {
  hub: 46462,
  lab: 45005,
  ion: 39438,
  ent: 16157,
  age: 9096,
  indigenous: 38,
  therapy: 19067,
  wellness: 17605,
  coaching: 15463,
  corp: 18826,
  sign: 7406,
  any: 37702,
  way: 21085,
  ish: 16326,
};

function publicationEnv(
  overrides: Record<string, string | undefined> = {},
): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "production",
    RIH_FORECAST_PUBLICATION_ENABLED: "1",
    RIH_FORECAST_LOCAL_PREVIEW: "0",
    RIH_FORECAST_PRIMARY_EXPERIENCE: "adjusted-v2",
    RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v1",
    ...overrides,
  } as NodeJS.ProcessEnv;
}

describe("RIH-FCAST-DATA-04 real-data-v2 release", () => {
  it("parses real-data-v2 without changing v1/v1 defaults", () => {
    expect(
      parseForecastPublicationReleaseSelector({
        RIH_FORECAST_PUBLICATION_RELEASE: undefined,
      } as unknown as NodeJS.ProcessEnv),
    ).toBe("v1");
    expect(
      parseForecastPublicationReleaseSelector({
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v1",
      } as unknown as NodeJS.ProcessEnv),
    ).toBe("real-data-v1");
    expect(
      parseForecastPublicationReleaseSelector({
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
      } as unknown as NodeJS.ProcessEnv),
    ).toBe("real-data-v2");
    expect(
      parseForecastPublicationReleaseSelector({
        RIH_FORECAST_PUBLICATION_RELEASE: FORECAST_REAL_DATA_V2_RELEASE_ID,
      } as unknown as NodeJS.ProcessEnv),
    ).toBe("real-data-v2");
  });

  it("resolves selector-specific artifact paths", () => {
    const cwd = "/tmp/rih-cwd";
    expect(
      resolveForecastPublicationArtifactPathForSelector(
        cwd,
        publicationEnv({ RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v1" }),
      ).absolutePath,
    ).toContain("experimental-registration-forecast-real-data-v1.json");
    expect(
      resolveForecastPublicationArtifactPathForSelector(
        cwd,
        publicationEnv({ RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2" }),
      ).absolutePath,
    ).toContain("experimental-registration-forecast-real-data-v2.json");
  });

  it("preserves the selected v1 artifact for Legacy routes", async () => {
    const legacy = await loadForecastLegacyArchiveCatalog({
      cwd: process.cwd(),
      env: publicationEnv({
        RIH_FORECAST_PUBLICATION_RELEASE: "v1",
        RIH_FORECAST_PUBLICATION_PATH: DECEMBER_FIXTURE_ARTIFACT,
      }),
    });
    expect(legacy).toEqual({
      status: "error",
      reason: "Forecast release artifact SHA-256 mismatch",
    });
  });

  it("requires the pinned December aggregate identity for coverage copy", () => {
    expect(isDecemberRealDataV2Evidence({ snapshotDate: "2026-12-07" })).toBe(false);
    expect(
      isDecemberRealDataV2Evidence({
        snapshotDate: "2026-12-07",
        measuredDemandSourceId: "unrecognized",
      }),
    ).toBe(false);
  });

  it("pins compact fixture and release artifact SHA identities", async () => {
    const compact = await readFile(
      path.resolve(process.cwd(), FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_RELATIVE_PATH),
    );
    expect(createHash("sha256").update(compact).digest("hex")).toBe(
      FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_EXPECTED_SHA256,
    );
    const release = await readFile(path.resolve(process.cwd(), DECEMBER_FIXTURE_ARTIFACT));
    expect(createHash("sha256").update(release).digest("hex")).toBe(
      FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_EXPECTED_SHA256,
    );
    const parsed = JSON.parse(release.toString("utf8")) as unknown;
    expect(isForecastRealDataV2ReleaseArtifact(parsed)).toBe(true);
    if (!isForecastRealDataV2ReleaseArtifact(parsed)) return;
    expect(parsed.observationCoverage.sourceEvaluatedAggregateSha256).toBe(
      FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256,
    );
    expect(parsed.catalog.snapshotDate).toBe(FORECAST_REAL_DATA_V2_SNAPSHOT_DATE);
    expect(parsed.catalog.strings).toHaveLength(1126);
  });

  it("loads December Adjusted V2 with accepted numerical regression", async () => {
    const env = publicationEnv({
      RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
      RIH_FORECAST_PUBLICATION_PATH: DECEMBER_FIXTURE_ARTIFACT,
    });
    const primary = await loadForecastAdjustedV2Catalog({
      access: "primary",
      env,
      cwd: process.cwd(),
    });
    expect(primary.status).toBe("ok");
    if (primary.status !== "ok") return;

    expect(primary.catalog.snapshotDate).toBe("2026-12-07");
    expect(primary.catalog.applicationCoverageSelectedCurrent).toBe(1126);
    expect(primary.catalog.summary.estimatedStringCount).toBe(792);
    expect(
      isDecemberRealDataV2Evidence({
        snapshotDate: primary.catalog.snapshotDate,
        measuredDemandSourceId: primary.catalog.measuredDemandSourceId,
      }),
    ).toBe(true);

    const by = new Map(primary.catalog.strings.map((row) => [row.stringLabel, row]));
    for (const [label, mid] of Object.entries(DECEMBER_MIDDLES)) {
      expect(by.get(label)?.estimatedDum?.middle).toBe(mid);
    }

    const ranked = [...primary.catalog.strings]
      .filter((row) => row.estimatedDum != null)
      .sort(
        (a, b) =>
          (b.estimatedDum?.middle ?? 0) - (a.estimatedDum?.middle ?? 0) ||
          a.stringLabel.localeCompare(b.stringLabel),
      )
      .slice(0, 6)
      .map((row) => row.stringLabel);
    expect(ranked).toEqual(["hub", "lab", "ion", "any", "labs", "way"]);

    const top20 = ranked.length
      ? [...primary.catalog.strings]
          .filter((row) => row.estimatedDum != null)
          .sort(
            (a, b) =>
              (b.estimatedDum?.middle ?? 0) - (a.estimatedDum?.middle ?? 0) ||
              a.stringLabel.localeCompare(b.stringLabel),
          )
          .slice(0, 20)
      : [];
    const morphInTop20 = top20
      .filter((row) => row.morphologicalRisk)
      .map((row) => row.stringLabel)
      .sort();
    expect(morphInTop20).toEqual(["ent", "ion"]);
  });

  it("keeps November primary estimates under real-data-v1 rollback", async () => {
    const env = publicationEnv({
      RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v1",
    });
    const primary = await loadForecastAdjustedV2Catalog({
      access: "primary",
      env,
      cwd: process.cwd(),
    });
    expect(primary.status).toBe("ok");
    if (primary.status !== "ok") return;
    expect(primary.catalog.snapshotDate).toBe("2026-11-07");
    const hub = primary.catalog.strings.find((row) => row.stringLabel === "hub");
    expect(hub?.estimatedDum?.middle).toBe(32985);
    expect(
      isDecemberRealDataV2Evidence({
        snapshotDate: primary.catalog.snapshotDate,
        measuredDemandSourceId: primary.catalog.measuredDemandSourceId,
      }),
    ).toBe(false);
  });

  it("preserves frozen Legacy November Modern/Historic for .ace", async () => {
    const env = publicationEnv({
      RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
      RIH_FORECAST_PUBLICATION_PATH: DECEMBER_FIXTURE_ARTIFACT,
    });
    const legacy = await loadForecastLegacyArchiveCatalog({
      cwd: process.cwd(),
      env,
    });
    expect(legacy.status).toBe("ok");
    if (legacy.status !== "ok") return;
    expect(isForecastRealDataCatalog(legacy.catalog)).toBe(true);
    if (!isForecastRealDataCatalog(legacy.catalog)) return;
    expect(legacy.catalog.snapshotDate).toBe("2026-11-07");
    expect(legacy.catalog.measuredDemandSourceId).toBe(
      FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
    );
    const ace = legacy.catalog.strings.find((row) => row.stringLabel === "ace");
    expect(ace?.models.modern.scenarios).toEqual({
      low: 240225,
      middle: 649196,
      high: 1614872,
    });
    expect(ace?.models.historic.scenarios).toEqual({
      low: 79891,
      middle: 189289,
      high: 623088,
    });
  });

  it("rejects missing, corrupt, and wrong-release December artifacts", async () => {
    const missing = await loadForecastCatalog({
      cwd: process.cwd(),
      env: publicationEnv({
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
        RIH_FORECAST_PUBLICATION_PATH: ".data/registration-forecast/publication/does-not-exist-v2.json",
      }),
    });
    expect(missing.status).toBe("error");
    if (missing.status === "error") {
      expect(missing.reason).toMatch(/missing/i);
    }

    const tmp = await mkdtemp(path.join(os.tmpdir(), "rih-fcast-data-04-"));
    const corruptPath = path.join(tmp, "corrupt-v2.json");
    await writeFile(corruptPath, "{not-json", "utf8");
    const corrupt = await loadForecastCatalog({
      cwd: process.cwd(),
      env: publicationEnv({
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
        RIH_FORECAST_PUBLICATION_PATH: corruptPath,
      }),
    });
    expect(corrupt.status).toBe("error");

    const wrongPath = path.join(tmp, "november-as-v2.json");
    await copyFile(path.resolve(process.cwd(), NOVEMBER_ARTIFACT), wrongPath);
    const wrong = await loadForecastCatalog({
      cwd: process.cwd(),
      env: publicationEnv({
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
        RIH_FORECAST_PUBLICATION_PATH: wrongPath,
      }),
    });
    expect(wrong.status).toBe("error");
    if (wrong.status === "error") {
      expect(wrong.reason).toMatch(/SHA-256 mismatch|malformed|rejected/i);
    }
  });

  it("does not silently substitute November when December SHA is mutated", async () => {
    const raw = await readFile(path.resolve(process.cwd(), DECEMBER_FIXTURE_ARTIFACT), "utf8");
    const parsed = JSON.parse(raw) as { catalog: { snapshotDate: string } };
    parsed.catalog.snapshotDate = "2026-11-07";
    const tmp = await mkdtemp(path.join(os.tmpdir(), "rih-fcast-data-04-bad-"));
    const badPath = path.join(tmp, "bad-v2.json");
    await writeFile(badPath, `${JSON.stringify(parsed)}\n`, "utf8");

    const loaded = await loadForecastCatalog({
      cwd: process.cwd(),
      env: publicationEnv({
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
        RIH_FORECAST_PUBLICATION_PATH: badPath,
      }),
    });
    expect(loaded.status).toBe("error");
  });

  it("serves November archive on /forecast when real-data-v2 + legacy primary", async () => {
    const loaded = await loadForecastCatalog({
      cwd: process.cwd(),
      env: publicationEnv({
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
        RIH_FORECAST_PUBLICATION_PATH: DECEMBER_FIXTURE_ARTIFACT,
        RIH_FORECAST_PRIMARY_EXPERIENCE: "legacy",
      }),
    });
    expect(loaded.status).toBe("ok");
    if (loaded.status !== "ok") return;
    expect(isForecastRealDataCatalog(loaded.catalog)).toBe(true);
    if (!isForecastRealDataCatalog(loaded.catalog)) return;
    expect(loaded.catalog.snapshotDate).toBe("2026-11-07");
  });

  it("keeps preview gate independent from publication release selector", () => {
    expect(
      isForecastAdjustedV2PreviewEnabled({
        NODE_ENV: "production",
        RIH_FORECAST_PUBLICATION_ENABLED: "1",
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
        RIH_FORECAST_PRIMARY_EXPERIENCE: "adjusted-v2",
      } as NodeJS.ProcessEnv),
    ).toBe(false);
    expect(
      isForecastPrimaryAdjustedV2({
        RIH_FORECAST_ADJUSTED_V2_PREVIEW: "1",
        NODE_ENV: "development",
        RIH_FORECAST_LOCAL_PREVIEW: "1",
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2",
      } as NodeJS.ProcessEnv),
    ).toBe(false);
  });

  it("leaves the November publication artifact bytes unchanged", async () => {
    const sha = createHash("sha256")
      .update(await readFile(path.resolve(process.cwd(), NOVEMBER_ARTIFACT)))
      .digest("hex");
    expect(sha).toBe(FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256);
  });

  it("compact fixture label/count set is 1,166 measured candidates", async () => {
    const compact = JSON.parse(
      await readFile(
        path.resolve(process.cwd(), FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_RELATIVE_PATH),
        "utf8",
      ),
    ) as {
      strings: Array<{ stringLabel: string; domainCount: number }>;
      sourceEvaluatedAggregateSha256: string;
    };
    expect(compact.strings).toHaveLength(1166);
    expect(compact.sourceEvaluatedAggregateSha256).toBe(
      FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256,
    );
  });
});
