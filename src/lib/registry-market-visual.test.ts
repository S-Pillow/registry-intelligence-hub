import { describe, expect, it } from "vitest";
import {
  buildMarketConcentrationVisual,
  buildMarketHistoryVisual,
  buildMarketMovementVisual,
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
        tldAsciiLabel: "info",
        displayLabel: ".info",
        href: "/market/info",
        totalDomains: 300,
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
    ],
    currentPeriodRows: [],
  };
}

describe("registry-market-visual", () => {
  it("computes concentration shares excluding missing as zero", () => {
    const visual = buildMarketConcentrationVisual(readyOverview());
    expect(visual.status).toBe("available");
    expect(visual.totalRepresentedReportedDomains).toBe(2000);
    expect(visual.topFiveShare).toBe(1);
    expect(visual.topTenShare).toBe(1);
    expect(visual.ranked[0]?.shareOfRepresented).toBe(0.5);
    expect(visual.missingReportCount).toBe(1);
  });

  it("distinguishes percentage growth from absolute volume", () => {
    const visual = buildMarketMovementVisual(readyOverview());
    expect(visual.status).toBe("available");
    const info = visual.rows.find((r) => r.tldAsciiLabel === "info")!;
    const com = visual.rows.find((r) => r.tldAsciiLabel === "com")!;
    expect(info.monthOverMonthGrowth).toBe(0.5);
    expect(com.monthOverMonthGrowth).toBe(0.01);
    expect(info.approximateAbsoluteChange).toBe(100); // 300 - 300/1.5
    expect(com.approximateAbsoluteChange).toBe(10); // ~1000 - 1000/1.01
    // High % is not the largest absolute move
    expect(Math.abs(info.approximateAbsoluteChange!)).toBeGreaterThan(
      Math.abs(com.approximateAbsoluteChange!),
    );
  });

  it("withholds history trend with fewer than two observations", () => {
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
    expect(visual.points).toHaveLength(1);
  });
});
