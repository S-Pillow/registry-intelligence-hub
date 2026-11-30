import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildForecastHistoricalContext,
  buildForecastRealDataCatalog,
  measuredMapFromAggregateStrings,
  unavailableHistoricMrrLookup,
} from "@/lib/forecast-real-data";
import { FORECAST_CONVERSION_FACTORS } from "@/lib/registration-forecast";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";

const COHORT = join(
  process.cwd(),
  "src/lib/fixtures/applicant-string-status-scd-cohort/browser-document.cohort.json",
);

function loadCohort(): RegistryApplicationsDocumentV2 {
  return JSON.parse(readFileSync(COHORT, "utf8")) as RegistryApplicationsDocumentV2;
}

describe("forecast-real-data (RIH-FCAST-DATA-01)", () => {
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
      referencePanelTlds: ["net", "org", "info", "biz", "app", "dev"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
      historic: unavailableHistoricMrrLookup({
        sourceReportingPeriod: "2026-06",
        asOfDate: "2026-10-27",
        limitation: "test historic unavailable",
      }),
    });

    expect(catalog.kind).toBe("scd-real-data-forecast-v1");
    expect(catalog.applicationCoverage.isStringConfirmationDay).toBe(true);
    // Cohort is a subset — every ranked string must come from SCD units with measured evidence.
    expect(catalog.strings.length).toBeGreaterThan(0);
    expect(catalog.strings.every((s) => measured.has(s.stringLabel))).toBe(true);
    expect(catalog.labelSet).not.toContain("wdo"); // example-list leakage check when not measured
  });

  it("keeps deactivated originals / withdrawn apps in historical context only", () => {
    const document = loadCohort();
    const context = buildForecastHistoricalContext(document);
    const deactivated = context.filter((c) => c.kind === "deactivated_original");
    const withdrawn = context.filter((c) => c.kind === "withdrawn_application");

    for (const entry of deactivated) {
      expect(entry.relatedCurrentString).toBeTruthy();
      expect(entry.relatedCurrentString).not.toBe(entry.stringLabel);
    }

    const measured = measuredMapFromAggregateStrings(
      deactivated.map((d) => ({ stringLabel: d.stringLabel, domainCount: 1 })),
    );
    // Even if deactivated labels appear in ActiveDNS, they must not enter rankings unless
    // they are also a selected current string on some other active application.
    const catalog = buildForecastRealDataCatalog({
      document,
      measuredByLabel: measured,
      measuredDemandSourceId: "test",
      activednsSnapshotDate: "2026-11-07",
      referencePanelTlds: ["net"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
    });
    for (const entry of deactivated) {
      const asCurrent = catalog.strings.find((s) => s.stringLabel === entry.stringLabel);
      // Deactivated-only originals should not appear unless another app still selects them.
      if (asCurrent) {
        expect(asCurrent.applicationIds.length).toBeGreaterThan(0);
      }
    }
    expect(catalog.historicalContext.length).toBe(context.length);
    expect(withdrawn.every((w) => w.note.toLowerCase().includes("withdrawn"))).toBe(true);
  });

  it("computes Modern Low/Middle/High from measured ActiveDNS counts without inventing demand", () => {
    const document = loadCohort();
    const domainCount = 62;
    const measured = measuredMapFromAggregateStrings([{ stringLabel: "master", domainCount }]);
    const catalog = buildForecastRealDataCatalog({
      document,
      measuredByLabel: measured,
      measuredDemandSourceId: "test",
      activednsSnapshotDate: "2026-11-07",
      referencePanelTlds: ["net"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
      historic: unavailableHistoricMrrLookup({
        sourceReportingPeriod: "2026-06",
        asOfDate: "2026-10-27",
        limitation: "no y+4",
      }),
    });

    const row = catalog.strings.find((s) => s.stringLabel === "master");
    expect(row).toBeTruthy();
    expect(row!.measuredDomainCount).toBe(62);
    expect(row!.scenarios).toEqual({
      low: Math.round(62 * FORECAST_CONVERSION_FACTORS.conservative),
      middle: Math.round(62 * FORECAST_CONVERSION_FACTORS.expected),
      high: Math.round(62 * FORECAST_CONVERSION_FACTORS.optimistic),
    });
    expect(row!.models.modern.scenarios).toEqual(row!.scenarios);
    expect(row!.models.historic.availability).toBe("unavailable");
    expect(row!.models.historic.scenarios).toBeNull();
    expect(row!.models.blend.availability).toBe("unavailable");
    expect(row!.models.blend.scenarios).toBeNull();
  });

  it("never zero-fills missing ActiveDNS evidence into rankings", () => {
    const document = loadCohort();
    const catalog = buildForecastRealDataCatalog({
      document,
      measuredByLabel: new Map(), // no evidence
      measuredDemandSourceId: "test",
      activednsSnapshotDate: "2026-11-07",
      referencePanelTlds: ["net"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
    });
    expect(catalog.strings).toEqual([]);
    expect(catalog.limitations.some((l) => /lacked ActiveDNS measured counts/i.test(l))).toBe(true);
  });

  it("marks Historic/Blend unavailable when Y+4 MRR evidence is absent, even with existing bases", () => {
    const document = loadCohort();
    const measured = measuredMapFromAggregateStrings([{ stringLabel: "master", domainCount: 10 }]);
    const historic = unavailableHistoricMrrLookup({
      sourceReportingPeriod: "2026-06",
      asOfDate: "2026-10-27",
      existingBaseByLabel: new Map([
        ["master", { totalDomains: 9999, reportingPeriod: "2026-06" }],
      ]),
      limitation: "depth insufficient for y+4",
    });
    // Force yearFour empty (already); existing base is context only.
    const catalog = buildForecastRealDataCatalog({
      document,
      measuredByLabel: measured,
      measuredDemandSourceId: "test",
      activednsSnapshotDate: "2026-11-07",
      referencePanelTlds: ["net"],
      sourceName: "ActiveDNS",
      sourceUrl: "https://activedns.net/",
      attribution: "ActiveDNS",
      historic,
    });
    const row = catalog.strings.find((s) => s.stringLabel === "master");
    expect(row?.existingRegistryBase?.totalDomains).toBe(9999);
    expect(row?.models.historic.scenarios).toBeNull();
    expect(row?.models.blend.scenarios).toBeNull();
    expect(catalog.modelAvailability.historic).toBe("unavailable");
    expect(catalog.modelAvailability.blend).toBe("unavailable");
  });
});
