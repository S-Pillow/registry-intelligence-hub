// @vitest-environment happy-dom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  ForecastMethodologyDisclosure,
  formatForecastConversionFactor,
} from "@/components/registry/forecast-methodology-disclosure";

afterEach(() => cleanup());

describe("ForecastMethodologyDisclosure", () => {
  it("includes .com when present, distinguishes measured vs modeled, and formats factors", () => {
    render(
      <ForecastMethodologyDisclosure
        catalog={{
          methodologySummary: "summary",
          disclaimer: "disclaimer",
          snapshotDate: "2026-11-07",
          referencePanelTlds: ["net", "org", "info", "biz", "app", "dev", "com"],
          sourceUrl: "https://activedns.net/",
          attribution: "attr",
          conversionFactors: {
            conservative: 1.347087123,
            expected: 3.641234567,
            optimistic: 9.057891011,
          },
        }}
      />,
    );
    const box = screen.getByTestId("forecast-methodology-disclosure");
    expect(box).toHaveTextContent("Measured ActiveDNS observations");
    expect(box).toHaveTextContent("Modeled registration estimates");
    expect(box).toHaveTextContent("1.347");
    expect(box).toHaveTextContent("3.641");
    expect(box).toHaveTextContent("9.058");
    expect(box.textContent).not.toMatch(/1\.347087/);
    expect(screen.getByTestId("forecast-methodology-reference-panel")).toHaveTextContent(".com");
    expect(box.textContent?.toLowerCase()).not.toMatch(/\.com and other tlds are not represented/);
  });

  it("formats conversion factors to three decimal places", () => {
    expect(formatForecastConversionFactor(1.347087123)).toBe("1.347");
    expect(formatForecastConversionFactor(0.8)).toBe("0.800");
  });
});
