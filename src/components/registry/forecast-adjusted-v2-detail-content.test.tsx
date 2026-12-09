// @vitest-environment happy-dom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ForecastAdjustedV2DetailContent } from "@/components/registry/forecast-adjusted-v2-detail-content";
import type {
  ForecastAdjustedV2CatalogView,
  ForecastAdjustedV2Row,
} from "@/lib/forecast-adjusted-demand-v2";

const catalog = {
  kind: "experimental-adjusted-forecast-v2",
  schemaVersion: 1,
  title: "Experimental Adjusted Forecast",
  heading: "Experimental Adjusted Forecast — 2026",
  disclaimer: "not a validated prediction",
  methodologySummary: "summary",
  limitations: [],
  shelfMultipliers: { low: 0.15, middle: 0.2, high: 0.29 },
  shelfSource: {
    label: "Toyroom next-round shelf-class reference",
    url: "https://toyroom.ai/research/next-round",
    note: "external",
  },
  purityDocumentKind: "forecast-adjusted-demand-purity-profiles-v1",
  purityDisclaimer: "assumed, not measured",
  snapshotDate: "2026-11-07",
  referencePanelTlds: ["com"],
  measuredDemandSourceId: "test",
  applicationCoverageSelectedCurrent: 1,
  summary: {
    estimatedStringCount: 1,
    morphologicalRiskCount: 1,
    brandExcludedCount: 0,
    demandUnavailableCount: 0,
    conversionNotRecommendedCount: 0,
  },
  labelSet: ["ion"],
  strings: [],
} as unknown as ForecastAdjustedV2CatalogView;

const row: ForecastAdjustedV2Row = {
  stringLabel: "ion",
  extension: ".ion",
  measuredDomainCount: 1000,
  status: "estimated",
  statusNote: "ok",
  confirmedClosedBrand: false,
  contested: false,
  compoundWordCandidate: true,
  purityProfileId: "morphological_ambiguous",
  purityProfileLabel: "Morphological / ambiguous",
  purityRates: { low: 0.02, middle: 0.1, high: 0.25 },
  purityClassification: "planning_assumption",
  morphologicalRisk: true,
  morphologicalRiskReason: "common morphological ending",
  adjustedDemand: { low: 20, middle: 100, high: 250 },
  estimatedDum: { low: 3, middle: 20, high: 73 },
  historicBenchmark: { low: 1, middle: 2, high: 3 },
  legacyModern: { low: 10, middle: 20, high: 30 },
  calculationExplanation: "Raw measured matches × assumed purity × shelf multipliers.",
  applicantCount: 1,
  applicantLegalNames: ["Example LLC"],
  applicantHrefs: ["/applicant?name=Example%20LLC"],
  applicationIds: ["APP-1"],
};

afterEach(() => cleanup());

describe("ForecastAdjustedV2DetailContent", () => {
  it("labels measured evidence separately from modeled assumptions", () => {
    render(<ForecastAdjustedV2DetailContent catalog={catalog} row={row} />);
    expect(screen.getByTestId("forecast-adjusted-v2-detail-heading")).toHaveTextContent(".ion");
    expect(screen.getByTestId("forecast-calculation-flow")).toHaveTextContent(/Observed input/i);
    expect(screen.getByTestId("forecast-calculation-flow")).toHaveTextContent(/Assumed relevance/i);
    expect(screen.getByTestId("forecast-scenario-range")).toBeInTheDocument();
    expect(screen.getByTestId("forecast-adjusted-v2-morph-warning")).toHaveTextContent(
      /Morphological-risk watchlist/i,
    );
    expect(screen.getByTestId("forecast-adjusted-v2-explanation")).toHaveTextContent(
      /assumed purity/i,
    );
    expect(screen.getByText(/Experimental Adjusted Forecast/i)).toBeInTheDocument();
    expect(screen.getByText(/not a validated prediction/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Validated Prediction$/i)).not.toBeInTheDocument();
  });

  it("omits development-preview framing in public presentation", () => {
    render(
      <ForecastAdjustedV2DetailContent
        catalog={catalog}
        row={row}
        presentation="public"
      />,
    );
    expect(screen.getByTestId("forecast-adjusted-v2-public-disclosure")).toBeInTheDocument();
    expect(screen.queryByText(/Development-gated preview/i)).not.toBeInTheDocument();
    expect(screen.getByText(/not a validated prediction/i)).toBeInTheDocument();
    expect(screen.getByTestId("forecast-adjusted-v2-detail-companion-nav")).toHaveTextContent(
      /Legacy Forecast/i,
    );
  });

  it("shows December coverage disclosure only for December evidence", () => {
    const { rerender } = render(
      <ForecastAdjustedV2DetailContent catalog={catalog} row={row} presentation="public" />,
    );
    expect(screen.queryByTestId("forecast-december-source-coverage")).not.toBeInTheDocument();
    expect(screen.getByTestId("forecast-adjusted-v2-snapshot")).toHaveTextContent(
      /November 7, 2026/,
    );

    rerender(
      <ForecastAdjustedV2DetailContent
        catalog={
          {
            ...catalog,
            snapshotDate: "2026-12-07",
            measuredDemandSourceId:
              "2c6c3590eca3482eb899d060e77dbda9c46dd17d1ea7090e03e4c0a741c3644e",
          } as ForecastAdjustedV2CatalogView
        }
        row={row}
        presentation="public"
      />,
    );
    expect(screen.getByTestId("forecast-december-source-coverage")).toHaveTextContent(
      /Source coverage update — December 2026/,
    );
    expect(screen.getByTestId("forecast-adjusted-v2-snapshot")).toHaveTextContent(
      /December 7, 2026/,
    );
  });
});
