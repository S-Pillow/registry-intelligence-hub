import { describe, expect, it } from "vitest";
import {
  approximateAbsoluteChangeFromMom,
  buildMarketConcentrationVisual,
  buildMarketHistoryVisual,
  buildMarketMovementVisual,
  reportingPeriodToMonthIndex,
} from "@/lib/registry-market-visual";
import type {
  RegistryMarketDetailModel,
  RegistryMarketOverviewModel,
} from "@/lib/market-baseline-ui";

function readyOverview(): RegistryMarketOverviewModel {
  return {
    status: "READY",
    userMessage: "ok",
    sourceReportingPeriod: "2026-06",
    sourcePeriodLabel: "June 2026",
    sourceSystemLabel: "ICANN Monthly Registry Reports — Transactions",
    publicationContentSha256: "a".repeat(64),
    publicationShaShort: "aaaaaaaaaaaa…",
    coverage: {
      tldCountInPublication: 5,
      availableAtSourcePeriod: 4,
      missingAtSourcePeriod: 1,
    },
    domainBaseRanking: [
      {
        rank: 1,
        tldAsciiLabel: "com",
        displayLabel: ".com",
        href: "/market/com",
        totalDomains: 1000,
        monthOverMonthGrowth: null,
      },
      {
        rank: 2,
        tldAsciiLabel: "net",
        displayLabel: ".net",
        href: "/market/net",
        totalDomains: 400,
        monthOverMonthGrowth: null,
      },
      {
        rank: 3,
        tldAsciiLabel: "org",
        displayLabel: ".org",
        href: "/market/org",
        totalDomains: 300,
        monthOverMonthGrowth: null,
      },
      {
        rank: 4,
        tldAsciiLabel: "zero",
        displayLabel: ".zero",
        href: "/market/zero",
        totalDomains: 0,
        monthOverMonthGrowth: null,
      },
    ],
    monthOverMonthGrowthRanking: [
      {
        rank: 1,
        tldAsciiLabel: "info",
        displayLabel: ".info",
        href: "/market/info",
        monthOverMonthGrowth: 0.5,
        totalDomains: 300,
      },
      {
        rank: 2,
        tldAsciiLabel: "com",
        displayLabel: ".com",
        href: "/market/com",
        monthOverMonthGrowth: 0.01,
        totalDomains: 1000,
      },
      {
        rank: 3,
        tldAsciiLabel: "bad",
        displayLabel: ".bad",
        href: "/market/bad",
        monthOverMonthGrowth: -1,
        totalDomains: 10,
      },
    ],
    currentPeriodRows: [],
  };
}

describe("registry-market-visual", () => {
  it("computes concentration over complete available population including valid zero", () => {
    const visual = buildMarketConcentrationVisual(readyOverview());
    expect(visual.status).toBe("available");
    expect(visual.totalRepresentedReportedDomains).toBe(1700);
    expect(visual.ranked).toHaveLength(4);
    expect(visual.ranked.find((r) => r.tldAsciiLabel === "zero")?.totalDomains).toBe(0);
    expect(visual.topFiveShare).toBe(1);
    expect(visual.missingReportCount).toBe(1);
  });

  it("reconstructs absolute change from MoM and prefers prior absolute when supplied", () => {
    const reconstructed = approximateAbsoluteChangeFromMom(300, 0.5);
    expect(reconstructed).toEqual({ previousBase: 200, absoluteChange: 100 });
    expect(approximateAbsoluteChangeFromMom(10, -1)).toBeNull();
    expect(approximateAbsoluteChangeFromMom(0, 0.1)).toEqual({
      previousBase: 0,
      absoluteChange: 0,
    });

    const visual = buildMarketMovementVisual(readyOverview());
    expect(visual.rows.find((r) => r.tldAsciiLabel === "bad")).toBeUndefined();
    const info = visual.rows.find((r) => r.tldAsciiLabel === "info")!;
    expect(info.approximateAbsoluteChange).toBe(100);
    expect(info.absoluteChangeMethod).toBe("reconstructed");

    const withPrior = buildMarketMovementVisual(
      readyOverview(),
      12,
      new Map([["info", 250]]),
    );
    const infoPrior = withPrior.rows.find((r) => r.tldAsciiLabel === "info")!;
    expect(infoPrior.previousBase).toBe(250);
    expect(infoPrior.approximateAbsoluteChange).toBe(50);
    expect(infoPrior.absoluteChangeMethod).toBe("prior-absolute");
  });

  it("places history on calendar months, marks gaps, and breaks line segments", () => {
    expect(reportingPeriodToMonthIndex("2026-01")).toBe(2026 * 12);
    const detail = {
      status: "READY",
      userMessage: "ok",
      tldAsciiLabel: "hub",
      displayLabel: ".hub",
      sourceReportingPeriod: "2026-06",
      sourcePeriodLabel: "June 2026",
      sourceSystemLabel: "ICANN MRR",
      publicationContentSha256: null,
      dataStateLabel: "Available",
      currentAvailability: "AVAILABLE",
      metrics: null,
      historyRows: [
        {
          reportingPeriod: "2026-01",
          periodLabel: "January 2026",
          availability: "AVAILABLE",
          dataStateLabel: "Available",
          totalDomains: 100,
          monthOverMonthGrowth: null,
          yearOverYearGrowth: null,
          netAddsCount: null,
          deleteCount: null,
          registrarBreadth: null,
        },
        {
          reportingPeriod: "2026-02",
          periodLabel: "February 2026",
          availability: "MISSING",
          dataStateLabel: "Report unavailable",
          totalDomains: null,
          monthOverMonthGrowth: null,
          yearOverYearGrowth: null,
          netAddsCount: null,
          deleteCount: null,
          registrarBreadth: null,
        },
        {
          reportingPeriod: "2026-04",
          periodLabel: "April 2026",
          availability: "AVAILABLE",
          dataStateLabel: "Available",
          totalDomains: 120,
          monthOverMonthGrowth: null,
          yearOverYearGrowth: null,
          netAddsCount: null,
          deleteCount: null,
          registrarBreadth: null,
        },
        {
          reportingPeriod: "2026-05",
          periodLabel: "May 2026",
          availability: "AVAILABLE",
          dataStateLabel: "Available",
          totalDomains: 130,
          monthOverMonthGrowth: null,
          yearOverYearGrowth: null,
          netAddsCount: null,
          deleteCount: null,
          registrarBreadth: null,
        },
      ],
      historyNote: null,
      topAccreditedRegistrars: [],
      specialSystemNote: null,
      provenance: null,
    } as RegistryMarketDetailModel;

    const visual = buildMarketHistoryVisual(detail);
    expect(visual.status).toBe("available");
    expect(visual.series.map((s) => s.reportingPeriod)).toEqual([
      "2026-01",
      "2026-02",
      "2026-03",
      "2026-04",
      "2026-05",
    ]);
    expect(visual.series.find((s) => s.reportingPeriod === "2026-02")?.availability).toBe("MISSING");
    expect(visual.series.find((s) => s.reportingPeriod === "2026-03")?.availability).toBe("MISSING");
    expect(visual.availablePoints).toHaveLength(3);
    // Jan alone, then Apr–May connected (gap breaks continuity)
    expect(visual.lineSegments.length).toBeGreaterThanOrEqual(2);
    expect(visual.lineSegments.some((seg) => seg.length >= 2)).toBe(true);
  });

  it("withholds history trend with fewer than two available observations", () => {
    const detail = {
      status: "READY",
      userMessage: "ok",
      tldAsciiLabel: "hub",
      displayLabel: ".hub",
      sourceReportingPeriod: "2026-06",
      sourcePeriodLabel: "June 2026",
      sourceSystemLabel: "ICANN MRR",
      publicationContentSha256: null,
      dataStateLabel: "Available",
      currentAvailability: "AVAILABLE",
      metrics: null,
      historyRows: [
        {
          reportingPeriod: "2026-06",
          periodLabel: "June 2026",
          availability: "AVAILABLE",
          dataStateLabel: "Available",
          totalDomains: 100,
          monthOverMonthGrowth: null,
          yearOverYearGrowth: null,
          netAddsCount: null,
          deleteCount: null,
          registrarBreadth: null,
        },
        {
          reportingPeriod: "2026-05",
          periodLabel: "May 2026",
          availability: "MISSING",
          dataStateLabel: "Report unavailable",
          totalDomains: null,
          monthOverMonthGrowth: null,
          yearOverYearGrowth: null,
          netAddsCount: null,
          deleteCount: null,
          registrarBreadth: null,
        },
      ],
      historyNote: "Stage-D baseline",
      topAccreditedRegistrars: [],
      specialSystemNote: null,
      provenance: null,
    } as RegistryMarketDetailModel;
    const visual = buildMarketHistoryVisual(detail);
    expect(visual.status).toBe("insufficient");
    expect(visual.availablePoints).toHaveLength(1);
  });
});
