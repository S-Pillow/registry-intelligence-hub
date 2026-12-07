import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildAdjustedDemandV2Catalog,
  buildAdjustedDemandV2ComparisonReport,
  computeAdjustedDemandBand,
  computeEstimatedDumBand,
  FORECAST_ADJUSTED_V2_KIND,
  FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS,
  FORECAST_ADJUSTED_V2_TITLE,
  projectAdjustedDemandV2Row,
} from "@/lib/forecast-adjusted-demand-v2";
import { isForecastAdjustedV2PreviewEnabled } from "@/lib/forecast-adjusted-demand-v2-gate";
import {
  buildForecastRealDataCatalog,
  measuredMapFromAggregateStrings,
} from "@/lib/forecast-real-data";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";

const COHORT = join(
  process.cwd(),
  "src/lib/fixtures/applicant-string-status-scd-cohort/browser-document.cohort.json",
);

function loadCohort(): RegistryApplicationsDocumentV2 {
  return JSON.parse(readFileSync(COHORT, "utf8")) as RegistryApplicationsDocumentV2;
}

function buildCatalog() {
  const document = loadCohort();
  return buildForecastRealDataCatalog({
    document,
    measuredByLabel: measuredMapFromAggregateStrings([
      { stringLabel: "age", domainCount: 1_000_000 },
      { stringLabel: "line", domainCount: 500_000 },
      { stringLabel: "hub", domainCount: 10_000 },
      { stringLabel: "ace", domainCount: 8_000 },
      { stringLabel: "master", domainCount: 100 },
      { stringLabel: "force", domainCount: 50 },
      { stringLabel: "airo", domainCount: 12 },
    ]),
    measuredDemandSourceId: "test-aggregate",
    activednsSnapshotDate: "2026-11-07",
    referencePanelTlds: ["net", "org", "info", "biz", "app", "dev", "com"],
    sourceName: "ActiveDNS",
    sourceUrl: "https://activedns.net/",
    attribution: "ActiveDNS",
    modernCalibration: {
      factors: { conservative: 1.347, expected: 3.641, optimistic: 9.057 },
      sampleSize: 20,
      note: "legacy modern heuristic",
      classification: "exploratory_heuristic",
    },
    historic: {
      sourceReportingPeriod: "2018-06",
      asOfDate: "2026-11-30",
      existingBaseByLabel: new Map(),
      yearFourByLabel: new Map(),
      cohortBenchmark: { low: 79891, middle: 189289, high: 623088 },
      cohortSize: 39,
      cohortMethod: "test cohort",
      historicLimitation: "",
    },
  });
}

describe("forecast-adjusted-demand-v2 (METHOD-02A)", () => {
  it("computes Low/Middle/High DUM from raw × purity × shelf multipliers", () => {
    const rates = { low: 0.02, middle: 0.1, high: 0.25 };
    const raw = 1_000_000;
    expect(computeAdjustedDemandBand(raw, rates)).toEqual({
      low: 20_000,
      middle: 100_000,
      high: 250_000,
    });
    expect(computeEstimatedDumBand(raw, rates)).toEqual({
      low: Math.round(raw * 0.02 * 0.15),
      middle: Math.round(raw * 0.1 * 0.2),
      high: Math.round(raw * 0.25 * 0.29),
    });
    expect(FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS).toEqual({
      low: 0.15,
      middle: 0.2,
      high: 0.29,
    });
  });

  it("applies morphological-risk treatment and preserves historic as context only", () => {
    const catalog = buildCatalog();
    const ageSource = catalog.strings.find((row) => row.stringLabel === "age");
    expect(ageSource).toBeTruthy();
    const age = projectAdjustedDemandV2Row(ageSource!);
    expect(age.morphologicalRisk).toBe(true);
    expect(age.purityProfileId).toBe("morphological_ambiguous");
    expect(age.estimatedDum).toEqual({
      low: Math.round(1_000_000 * 0.02 * 0.15),
      middle: Math.round(1_000_000 * 0.1 * 0.2),
      high: Math.round(1_000_000 * 0.25 * 0.29),
    });
    expect(age.historicBenchmark).toEqual({ low: 79891, middle: 189289, high: 623088 });
    expect(age.legacyModern?.middle).toBe(Math.round(1_000_000 * 3.641));
    // V2 must not silently become a Modern/Historic blend.
    expect(age.estimatedDum?.middle).not.toBe(
      Math.round(0.5 * (age.legacyModern!.middle + age.historicBenchmark!.middle)),
    );
  });

  it("withholds brand forecasts and preserves zero vs unavailable demand", () => {
    const catalog = buildCatalog();
    const brand = catalog.strings.find((row) => row.confirmedClosedBrand);
    expect(brand).toBeTruthy();
    const brandRow = projectAdjustedDemandV2Row(brand!);
    expect(brandRow.status).toBe("excluded_brand");
    expect(brandRow.estimatedDum).toBeNull();
    expect(brandRow.adjustedDemand).toBeNull();

    const missing = projectAdjustedDemandV2Row({
      ...catalog.strings[0]!,
      stringLabel: "zzmissing",
      extension: ".zzmissing",
      measuredDomainCount: null,
      confirmedClosedBrand: false,
      status: "demand_unavailable",
      scenarios: null,
      models: {
        modern: {
          kind: "modern",
          availability: "unavailable",
          scenarios: null,
          rationale: "missing",
          sourceDates: [],
          coverageNote: null,
        },
        historic: catalog.strings[0]!.models.historic,
        blend: {
          kind: "blend",
          availability: "unavailable",
          scenarios: null,
          rationale: "missing",
          sourceDates: [],
          coverageNote: null,
        },
      },
    });
    expect(missing.status).toBe("demand_unavailable");
    expect(missing.estimatedDum).toBeNull();

    const zero = projectAdjustedDemandV2Row({
      ...catalog.strings.find((row) => row.stringLabel === "hub")!,
      measuredDomainCount: 0,
    });
    expect(zero.status).toBe("estimated");
    expect(zero.measuredDomainCount).toBe(0);
    expect(zero.estimatedDum).toEqual({ low: 0, middle: 0, high: 0 });
  });

  it("projects from SCD selected/current catalog without altering legacy Modern bands", () => {
    const catalog = buildCatalog();
    const before = catalog.strings.find((row) => row.stringLabel === "hub")!.models.modern
      .scenarios;
    const v2 = buildAdjustedDemandV2Catalog(catalog);
    expect(v2.kind).toBe(FORECAST_ADJUSTED_V2_KIND);
    expect(v2.title).toBe(FORECAST_ADJUSTED_V2_TITLE);
    expect(v2.applicationCoverageSelectedCurrent).toBe(
      catalog.applicationCoverage.selectedCurrentStringCount,
    );
    expect(v2.disclaimer).toMatch(/not a validated prediction/i);
    expect(v2.methodologySummary).toMatch(/assumed purity/i);
    expect(
      catalog.strings.find((row) => row.stringLabel === "hub")!.models.modern.scenarios,
    ).toEqual(before);

    const hub = v2.strings.find((row) => row.stringLabel === "hub")!;
    expect(hub.purityProfileId).toBe("general_unreviewed");
    expect(hub.estimatedDum).toEqual({
      low: Math.round(10_000 * 0.5 * 0.15),
      middle: Math.round(10_000 * 0.75 * 0.2),
      high: Math.round(10_000 * 1.0 * 0.29),
    });
  });

  it("builds comparison rows that highlight large middle deltas", () => {
    const catalog = buildCatalog();
    const report = buildAdjustedDemandV2ComparisonReport(catalog, {
      focusLabels: ["age", "hub"],
    });
    const age = report.focus.find((row) => row.stringLabel === "age")!;
    expect(age.morphologicalRisk).toBe(true);
    expect(age.middlePercentChange).not.toBeNull();
    expect(age.middlePercentChange!).toBeLessThan(-50);
    expect(report.topByAdjustedMiddle[0]?.adjustedDum?.middle).toBeGreaterThan(0);
  });

  it("keeps the Adjusted V2 preview gate off by default", () => {
    expect(isForecastAdjustedV2PreviewEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(
      isForecastAdjustedV2PreviewEnabled({
        NODE_ENV: "development",
        RIH_FORECAST_LOCAL_PREVIEW: "1",
      }),
    ).toBe(false);
    expect(
      isForecastAdjustedV2PreviewEnabled({
        NODE_ENV: "development",
        RIH_FORECAST_LOCAL_PREVIEW: "1",
        RIH_FORECAST_ADJUSTED_V2_PREVIEW: "1",
      }),
    ).toBe(true);
    expect(
      isForecastAdjustedV2PreviewEnabled({
        NODE_ENV: "production",
        RIH_FORECAST_PUBLICATION_ENABLED: "1",
        RIH_FORECAST_ADJUSTED_V2_PREVIEW: "1",
      } as NodeJS.ProcessEnv),
    ).toBe(true);
  });
});
