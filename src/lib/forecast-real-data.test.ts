import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildForecastHistoricalContext,
  buildForecastRealDataCatalog,
  measuredMapFromAggregateStrings,
  unavailableHistoricMrrLookup,
} from "@/lib/forecast-real-data";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";

const COHORT = join(
  process.cwd(),
  "src/lib/fixtures/applicant-string-status-scd-cohort/browser-document.cohort.json",
);

function loadCohort(): RegistryApplicationsDocumentV2 {
  return JSON.parse(readFileSync(COHORT, "utf8")) as RegistryApplicationsDocumentV2;
}

describe("forecast-real-data (RIH-FCAST-DATA-02)", () => {
  it("drives the universe from SCD selected/current strings, not an example list", () => {
    const document = loadCohort();
    expect(document.snapshotId).toContain("string-confirmation");

    const measured = measuredMapFromAggregateStrings([
      { stringLabel: "master", domainCount: 100 },
      { stringLabel: "force", domainCount: 50 },
      { stringLabel: "hub", domainCount: 10 },
    ]);

    const catalog = buildForecastRealDataCatalog({
      document,
      measuredByLabel: measured,
      measuredDemandSourceId: "test-aggregate",
      activednsSnapshotDate: "2026-11-07",
      referencePanelTlds: ["net", "org", "info", "biz", "app", "dev", "com"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
      historic: unavailableHistoricMrrLookup({
        sourceReportingPeriod: "2026-06",
        asOfDate: "2026-10-27",
        limitation: "test historic unavailable",
      }),
      modernCalibration: {
        factors: { conservative: 1, expected: 2, optimistic: 3 },
        sampleSize: 10,
        note: "test calibration",
      },
    });

    expect(catalog.kind).toBe("scd-real-data-forecast-v1");
    expect(catalog.applicationCoverage.isStringConfirmationDay).toBe(true);
    expect(catalog.strings.length).toBeGreaterThan(0);
    expect(catalog.labelSet).toContain("master");
  });

  it("keeps deactivated originals / withdrawn apps in historical context only", () => {
    const document = loadCohort();
    const context = buildForecastHistoricalContext(document);
    const deactivated = context.filter((c) => c.kind === "deactivated_original");
    expect(deactivated.length).toBeGreaterThan(0);
    for (const entry of deactivated) {
      expect(entry.relatedCurrentString).toBeTruthy();
      expect(entry.relatedCurrentString).not.toBe(entry.stringLabel);
    }
  });

  it("computes Modern from calibrated factors and Historic from cohort benchmark", () => {
    const document = loadCohort();
    const domainCount = 62;
    const measured = measuredMapFromAggregateStrings([{ stringLabel: "master", domainCount }]);
    const catalog = buildForecastRealDataCatalog({
      document,
      measuredByLabel: measured,
      measuredDemandSourceId: "test",
      activednsSnapshotDate: "2026-11-07",
      referencePanelTlds: ["net", "org", "info", "biz", "app", "dev", "com"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
      modernCalibration: {
        factors: { conservative: 0.5, expected: 1.0, optimistic: 1.5 },
        sampleSize: 12,
        note: "calibrated",
      },
      historic: {
        sourceReportingPeriod: "2018-06",
        asOfDate: "2026-11-30",
        existingBaseByLabel: new Map(),
        yearFourByLabel: new Map(),
        cohortBenchmark: { low: 1000, middle: 2000, high: 3000 },
        cohortSize: 20,
        cohortMethod: "test cohort",
        historicLimitation: "",
      },
    });

    const row = catalog.strings.find((s) => s.stringLabel === "master");
    expect(row).toBeTruthy();
    expect(row!.measuredDomainCount).toBe(62);
    expect(row!.models.modern.scenarios).toEqual({ low: 31, middle: 62, high: 93 });
    expect(row!.models.modern.availability).toBe("experimental");
    expect(row!.models.historic.scenarios).toEqual({ low: 1000, middle: 2000, high: 3000 });
    expect(row!.models.blend.scenarios).toEqual({ low: 516, middle: 1031, high: 1547 });
    expect(row!.models.blend.availability).toBe("experimental");
    expect(catalog.modelAvailability.modern).toBe("experimental");
    expect(catalog.modelAvailability.historic).toBe("available");
    expect(catalog.modelAvailability.blend).toBe("experimental");
    expect(row!.models.historic.rationale).toMatch(/cohort reference benchmark/i);
    expect(row!.models.blend.rationale).toMatch(/does not increase validity/i);
  });

  it("retains unmeasured SCD strings as demand_unavailable instead of dropping them", () => {
    const document = loadCohort();
    const catalog = buildForecastRealDataCatalog({
      document,
      measuredByLabel: new Map(),
      measuredDemandSourceId: "test",
      activednsSnapshotDate: "2026-11-07",
      referencePanelTlds: ["com"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
      modernCalibration: {
        factors: { conservative: 1, expected: 2, optimistic: 3 },
        sampleSize: 5,
        note: "calibrated",
      },
      historic: {
        sourceReportingPeriod: "2018-06",
        asOfDate: "2026-11-30",
        existingBaseByLabel: new Map(),
        yearFourByLabel: new Map(),
        cohortBenchmark: { low: 10, middle: 20, high: 30 },
        cohortSize: 20,
        cohortMethod: "test",
        historicLimitation: "",
      },
    });
    expect(catalog.strings.length).toBeGreaterThan(0);
    expect(catalog.strings.every((s) => s.measuredDomainCount == null)).toBe(true);
    expect(catalog.strings.every((s) => s.status === "demand_unavailable" || s.confirmedClosedBrand)).toBe(
      true,
    );
    expect(catalog.strings.every((s) => s.models.modern.scenarios == null)).toBe(true);
    expect(catalog.limitations.some((l) => /demand unavailable|lacked ActiveDNS/i.test(l))).toBe(true);
  });

  it("does not apply legacy factors when calibration is missing on an expanded panel", () => {
    const document = loadCohort();
    const measured = measuredMapFromAggregateStrings([{ stringLabel: "master", domainCount: 100 }]);
    const catalog = buildForecastRealDataCatalog({
      document,
      measuredByLabel: measured,
      measuredDemandSourceId: "test",
      activednsSnapshotDate: "2026-11-07",
      referencePanelTlds: ["net", "org", "info", "biz", "app", "dev", "com"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
      modernCalibration: {
        factors: null,
        sampleSize: 2,
        note: "insufficient calibration",
      },
      historic: unavailableHistoricMrrLookup({
        sourceReportingPeriod: "2026-06",
        asOfDate: "2026-10-27",
        limitation: "no cohort",
      }),
    });
    const row = catalog.strings.find((s) => s.stringLabel === "master");
    expect(row?.models.modern.scenarios).toBeNull();
    expect(row?.models.blend.scenarios).toBeNull();
    expect(row?.status).toBe("conversion_not_recommended");
  });
});
