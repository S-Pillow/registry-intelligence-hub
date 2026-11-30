import { describe, expect, it } from "vitest";
import {
  addMonthsToPeriod,
  historicBenchmarkFromCohort,
  percentileNearestRank,
  selectNearestPeriod,
  summarizeCohortDomains,
  type HistoricCohortDocument,
} from "@/lib/forecast-historic-cohort";
import { launchAnchorByLabel } from "@/lib/forecast-historic-launch-anchors";

describe("forecast-historic-cohort", () => {
  it("adds 48 months for year-four target periods", () => {
    expect(addMonthsToPeriod("2014-06", 48)).toBe("2018-06");
    expect(addMonthsToPeriod("2015-12", 48)).toBe("2019-12");
  });

  it("anchors .app to GA 2018-05 rather than first MRR 2015-07", () => {
    const app = launchAnchorByLabel("app");
    expect(app?.generalAvailabilityPeriod).toBe("2018-05");
    expect(addMonthsToPeriod(app!.generalAvailabilityPeriod, 48)).toBe("2022-05");
  });

  it("selects nearest period within tolerance", () => {
    const hit = selectNearestPeriod(["2018-05", "2018-06", "2018-08"], "2018-06", 3);
    expect(hit).toEqual({ period: "2018-06", offsetMonths: 0 });
    expect(selectNearestPeriod(["2017-01"], "2018-06", 3)).toBeNull();
  });

  it("computes cohort p25/p50/p75 without inventing members", () => {
    const summary = summarizeCohortDomains([10, 20, 30, 40, 100]);
    expect(summary.low).toBe(percentileNearestRank([10, 20, 30, 40, 100], 0.25));
    expect(summary.middle).toBe(percentileNearestRank([10, 20, 30, 40, 100], 0.5));
    expect(summary.high).toBe(percentileNearestRank([10, 20, 30, 40, 100], 0.75));
  });

  it("requires a minimum cohort size for a benchmark band", () => {
    const tiny: HistoricCohortDocument = {
      schemaVersion: 2,
      kind: "forecast-historic-y4-cohort-v2",
      generatedAt: "2026-11-30T00:00:00Z",
      mrrIndexUrl: "https://www.icann.org/resources/pages/registry-reports",
      selectionCriteria: [],
      exclusions: [],
      uncertaintyNotes: [],
      yearFourMonths: 48,
      periodToleranceMonths: 3,
      requestedSeedCount: 2,
      included: [
        {
          tldAsciiLabel: "a",
          resourcePageUrl: "x",
          operationalStartPeriod: "2014-01",
          operationalStartDate: "2014-01-15",
          operationalStartSourceUrl: "https://example.test/ga",
          operationalStartSourceLabel: "test",
          firstReportingPeriod: "2014-01",
          firstMrrMonthsBeforeGa: 0,
          targetYearFourPeriod: "2018-01",
          selectedReportingPeriod: "2018-01",
          periodOffsetMonths: 0,
          totalDomains: 100,
          sourceUrl: "u",
          rawSha256: "a".repeat(64),
          method: "general_availability_plus_48_months",
        },
      ],
      skipped: [],
      summary: { includedCount: 1, skippedCount: 0, low: 100, middle: 100, high: 100, min: 100, max: 100 },
    };
    expect(historicBenchmarkFromCohort(tiny)).toBeNull();
  });
});
