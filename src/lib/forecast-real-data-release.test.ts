import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadForecastCatalog } from "@/lib/forecast-catalog-server";
import {
  FORECAST_REAL_DATA_KIND,
  FORECAST_REAL_DATA_SCHEMA_VERSION,
  type ForecastRealDataCatalogView,
} from "@/lib/forecast-real-data";
import {
  FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_KIND,
  FORECAST_REAL_DATA_RELEASE_ID,
  buildForecastRealDataReleaseArtifact,
  isForecastRealDataReleaseArtifact,
  parseForecastPublicationReleaseSelector,
  sha256Hex,
  stableStringifyForecastRealDataRelease,
} from "@/lib/forecast-real-data-release";
import { FORECAST_PUBLIC_SCENARIO_LABELS } from "@/lib/forecast-publication-candidate";

function minimalCatalog(): ForecastRealDataCatalogView {
  return {
    kind: FORECAST_REAL_DATA_KIND,
    schemaVersion: FORECAST_REAL_DATA_SCHEMA_VERSION,
    heading: "Experimental Registration Forecast — 2026",
    summary: {
      measuredStringCount: 1,
      estimatedStringCount: 1,
      conversionNotRecommendedCount: 0,
      zeroMeasuredDemandCount: 0,
    },
    conversionFactors: { conservative: 1, expected: 2, optimistic: 3 },
    publicScenarioLabels: { ...FORECAST_PUBLIC_SCENARIO_LABELS },
    snapshotDate: "2026-11-07",
    referencePanelTlds: ["net", "org", "info", "biz", "app", "dev", "com"],
    sourceName: "ActiveDNS",
    sourceUrl: "https://activedns.net/",
    attribution: "ActiveDNS",
    sourcePreviewSha256: FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
    sourceAggregateSha256: FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
    disclaimer: "experimental",
    methodologySummary: "test",
    limitations: [],
    labelSet: ["ace"],
    applicationCoverage: {
      snapshotId: FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
      publishedAt: "2026-11-17T00:00:00.000Z",
      retrievedAt: "2026-11-17T00:00:00.000Z",
      isStringConfirmationDay: true,
      observedApplicationRecords: 1,
      officialApplications: 1,
      knownExcludedRecordCount: 0,
      activeApplications: 1,
      deactivatedApplications: 0,
      withdrawnApplications: 0,
      selectedCurrentStringCount: 1,
      brandExcludedFromPrimaryRankings: 0,
      unmatchedOfficialGap: 0,
      coverageNote: "test",
    },
    modelAvailability: {
      modern: "experimental",
      historic: "available",
      blend: "experimental",
    },
    modelNotes: {
      modern: "exploratory",
      historic: "benchmark",
      blend: "exploratory blend",
    },
    historicalContext: [],
    measuredDemandSourceId: FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
    activednsSnapshotDate: "2026-11-07",
    strings: [
      {
        stringLabel: "ace",
        extension: ".ace",
        measuredDomainCount: 178295,
        status: "estimated",
        scenarios: { low: 1, middle: 2, high: 3 },
        brandDesignationObserved: false,
        contested: false,
        origins: ["applied-string"],
        sourceDetail: "test",
        applicantCount: 1,
        applicantLegalNames: ["Example"],
        applicantHrefs: ["/applicant/example"],
        applicationIds: ["1"],
        brandApplicationCount: 0,
        confirmedClosedBrand: false,
        selectionModes: [],
        scdContentionStatus: "uncontested_in_scd_capture",
        officialContentionSetIds: [],
        models: {
          modern: {
            kind: "modern",
            availability: "experimental",
            scenarios: { low: 240225, middle: 649196, high: 1614872 },
            rationale: "exploratory",
            sourceDates: ["2026-11-07"],
            coverageNote: null,
          },
          historic: {
            kind: "historic",
            availability: "available",
            scenarios: { low: 79891, middle: 189289, high: 623088 },
            rationale: "benchmark",
            sourceDates: ["2026-06"],
            coverageNote: null,
          },
          blend: {
            kind: "blend",
            availability: "experimental",
            scenarios: { low: 160058, middle: 419243, high: 1118980 },
            rationale: "exploratory blend",
            sourceDates: ["2026-11-07", "2026-06"],
            coverageNote: null,
          },
        },
        activeModel: "modern",
        existingRegistryBase: null,
      },
    ],
  };
}

describe("forecast-real-data-release", () => {
  it("parses the production release selector", () => {
    expect(
      parseForecastPublicationReleaseSelector(
        { RIH_FORECAST_PUBLICATION_RELEASE: undefined } as unknown as NodeJS.ProcessEnv,
      ),
    ).toBe("v1");
    expect(
      parseForecastPublicationReleaseSelector(
        { RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v1" } as unknown as NodeJS.ProcessEnv,
      ),
    ).toBe("real-data-v1");
    expect(
      parseForecastPublicationReleaseSelector(
        { RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v2" } as unknown as NodeJS.ProcessEnv,
      ),
    ).toBe("real-data-v2");
  });

  it("builds a typed real-data release wrapper", () => {
    const release = buildForecastRealDataReleaseArtifact({
      catalog: minimalCatalog(),
      sourceCommit: "39f076cb63e9cc7a1341d5561125a32289c62357",
      applicationsSnapshotId: FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
      contentionSnapshotId: FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT,
      activednsAggregateSha256: FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
      historicCohortKind: "forecast-historic-y4-cohort-v2",
      historicCohortSize: 39,
      generatedAt: "2026-11-30T13:00:00.000Z",
    });
    expect(isForecastRealDataReleaseArtifact(release)).toBe(true);
    expect(release.kind).toBe(FORECAST_REAL_DATA_RELEASE_KIND);
    expect(release.releaseId).toBe(FORECAST_REAL_DATA_RELEASE_ID);
  });

  it("fails closed when a selected real-data artifact hash does not match the pin", async () => {
    const root = path.join(os.tmpdir(), `rih-rdrel-bad-${process.pid}-${Date.now()}`);
    await mkdir(path.join(root, ".data/registration-forecast/publication"), { recursive: true });
    const release = buildForecastRealDataReleaseArtifact({
      catalog: minimalCatalog(),
      sourceCommit: "39f076cb63e9cc7a1341d5561125a32289c62357",
      applicationsSnapshotId: FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
      contentionSnapshotId: FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT,
      activednsAggregateSha256: FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
      historicCohortKind: "forecast-historic-y4-cohort-v2",
      historicCohortSize: 39,
      generatedAt: "2026-11-30T13:00:00.000Z",
    });
    const serialized = stableStringifyForecastRealDataRelease(release);
    expect(sha256Hex(serialized)).not.toBe(FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256);
    await writeFile(
      path.join(
        root,
        ".data/registration-forecast/publication/experimental-registration-forecast-real-data-v1.json",
      ),
      serialized,
      "utf8",
    );

    const bad = await loadForecastCatalog({
      cwd: root,
      env: {
        NODE_ENV: "production",
        RIH_FORECAST_PUBLICATION_ENABLED: "1",
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v1",
        RIH_FORECAST_LOCAL_PREVIEW: "0",
      } as NodeJS.ProcessEnv,
    });
    expect(bad.status).toBe("error");
    if (bad.status === "error") {
      expect(bad.reason).toMatch(/SHA-256 mismatch/i);
    }
  });

  it("loads the accepted staged real-data release under production selector", async () => {
    const staged = path.resolve(
      process.cwd(),
      ".data/registration-forecast/staging/fcast-data-prod/experimental-registration-forecast-real-data-v1.json",
    );
    const raw = await readFile(staged);
    expect(sha256Hex(raw)).toBe(FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256);

    const root = path.join(os.tmpdir(), `rih-rdrel-ok-${process.pid}-${Date.now()}`);
    const destDir = path.join(root, ".data/registration-forecast/publication");
    await mkdir(destDir, { recursive: true });
    const dest = path.join(destDir, "experimental-registration-forecast-real-data-v1.json");
    await copyFile(staged, dest);

    const loaded = await loadForecastCatalog({
      cwd: root,
      env: {
        NODE_ENV: "production",
        RIH_FORECAST_PUBLICATION_ENABLED: "1",
        RIH_FORECAST_PUBLICATION_RELEASE: "real-data-v1",
        RIH_FORECAST_LOCAL_PREVIEW: "0",
      } as NodeJS.ProcessEnv,
    });
    expect(loaded.status).toBe("ok");
    if (loaded.status !== "ok") return;
    expect(loaded.mode).toBe("production-real-data");
    expect(loaded.candidateSha256).toBe(FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256);
    expect(loaded.catalog.heading).toMatch(/Experimental Registration Forecast/);
    const ace = loaded.catalog.strings.find((s) => s.stringLabel === "ace");
    expect(ace && "models" in ace).toBe(true);
    if (!ace || !("models" in ace)) return;
    expect(ace.models.modern.scenarios).toEqual({
      low: 240225,
      middle: 649196,
      high: 1614872,
    });
    expect(ace.models.historic.scenarios).toEqual({
      low: 79891,
      middle: 189289,
      high: 623088,
    });
    expect(ace.models.blend.scenarios).toEqual({
      low: 160058,
      middle: 419243,
      high: 1118980,
    });
  });
});
