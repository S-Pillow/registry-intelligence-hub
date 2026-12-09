/** @vitest-environment happy-dom */

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ForecastCalculationFlow } from "@/components/registry/forecast-calculation-flow";
import type { ForecastAdjustedV2Row } from "@/lib/forecast-adjusted-demand-v2";

afterEach(() => cleanup());

function hubRow(overrides: Partial<ForecastAdjustedV2Row> = {}): ForecastAdjustedV2Row {
  return {
    stringLabel: "hub",
    extension: ".hub",
    measuredDomainCount: 309_746,
    status: "estimated",
    statusNote: "Estimated",
    confirmedClosedBrand: false,
    contested: false,
    compoundWordCandidate: false,
    purityProfileId: "general_unreviewed",
    purityProfileLabel: "General / unreviewed",
    purityRates: { low: 0.5, middle: 0.75, high: 1 },
    purityClassification: "planning_assumption",
    morphologicalRisk: false,
    morphologicalRiskReason: null,
    adjustedDemand: { low: 154_873, middle: 232_310, high: 309_746 },
    estimatedDum: { low: 23_231, middle: 46_462, high: 89_826 },
    historicBenchmark: null,
    legacyModern: null,
    calculationExplanation: "test",
    applicantCount: 1,
    applicantLegalNames: ["Example"],
    applicantHrefs: ["/applicant?q=Example"],
    applicationIds: ["1"],
    ...overrides,
  };
}

describe("ForecastCalculationFlow", () => {
  it("renders .hub middle-band calculation parity", () => {
    render(<ForecastCalculationFlow row={hubRow()} autoPlay={false} />);
    const root = screen.getByTestId("forecast-calculation-flow");
    expect(root).toHaveTextContent("309,746");
    expect(root).toHaveTextContent("75%");
    expect(root).toHaveTextContent("232,310");
    expect(root).toHaveTextContent("20%");
    expect(root).toHaveTextContent("46,462");
    expect(root).toHaveTextContent("raw matches");
    expect(root).toHaveTextContent("~4-year DUM (middle)");
  });

  it("handles unavailable scenarios without fabricating zeros", () => {
    render(
      <ForecastCalculationFlow
        row={hubRow({
          measuredDomainCount: 12,
          adjustedDemand: null,
          estimatedDum: null,
          status: "conversion_not_recommended",
          statusNote: "Conversion not recommended",
        })}
        autoPlay={false}
      />,
    );
    expect(screen.getByTestId("forecast-calculation-unavailable")).toHaveTextContent(
      /Measured matches \(12\)/i,
    );
  });
});
