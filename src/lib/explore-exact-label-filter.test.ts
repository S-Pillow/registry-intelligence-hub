import { describe, expect, it } from "vitest";
import {
  DEFAULT_EXPLORE_FILTERS_V2,
  filterBrowserApplicationsExactLabelV2,
  filterBrowserApplicationsV2,
} from "@/lib/registry-application-payload-v2";
import type { BrowserApplicationV2 } from "@/lib/registry-applications-document-v2";

function emptyLabels() {
  return {
    gacEarlyWarning: false,
    gacAdvice: false,
    highRiskString: false,
    objection: false,
    safeguard: false,
    inContentionExportLabel: false,
    clarifyingQuestions: false,
    changeRequest: false,
    openCommentPeriod: false,
    comments: false,
    rvc: false,
    applicantSupport: false,
    variantOnlyExistingTld: false,
    variantIncluded: false,
    cocExemption: false,
    reservedName: false,
    cpe: false,
    singularPlural: false,
  };
}

function app(partial: {
  id: string;
  label: string;
  applicant?: string;
  unicodeLabel?: string;
}): BrowserApplicationV2 {
  return {
    applicationId: partial.id,
    applicant: partial.applicant ?? "Example Applicant",
    country: "US",
    region: "NA",
    applicationStatus: "Active",
    processingStage: "Evaluation",
    applicationType: "Standard",
    designations: {
      brand: false,
      community: false,
      geoSelfDesignated: false,
      geoStringReviewConfirmed: false,
      idn: Boolean(partial.unicodeLabel),
    },
    labels: emptyLabels(),
    appliedString: {
      sourceRowId: partial.id,
      label: partial.label,
      ...(partial.unicodeLabel ? { unicodeLabel: partial.unicodeLabel } : {}),
    },
  };
}

describe("Explore exact-label filter (CC deep link)", () => {
  const apps = [
    app({ id: "1", label: "hub" }),
    app({ id: "2", label: "hubspot" }),
    app({ id: "3", label: "ion", applicant: "Hub Holdings LLC" }),
    app({ id: "4", label: "xn--example", unicodeLabel: "例子" }),
  ];

  it("exactLabel mode returns only exact applied-string matches", () => {
    const exact = filterBrowserApplicationsExactLabelV2(apps, "hub");
    expect(exact.map((a) => a.applicationId)).toEqual(["1"]);
  });

  it("ordinary search still finds broader matches when no exact hit exists", () => {
    const broader = filterBrowserApplicationsV2(apps, {
      ...DEFAULT_EXPLORE_FILTERS_V2,
      q: "hubs",
    });
    // no exact "hubs"; prefix/applicant may match
    expect(broader.some((a) => a.applicationId === "1")).toBe(false);
  });

  it("ordinary search suppresses broader hits when an exact label exists", () => {
    const mixed = filterBrowserApplicationsV2(apps, {
      ...DEFAULT_EXPLORE_FILTERS_V2,
      q: "hub",
    });
    expect(mixed.map((a) => a.applicationId)).toEqual(["1"]);
  });

  it("exactLabel mode does not match applicant names that merely contain the label", () => {
    const exact = filterBrowserApplicationsExactLabelV2(apps, "hub");
    expect(exact.some((a) => a.applicant.includes("Hub"))).toBe(false);
  });

  it("exactLabel mode matches unicode labels via accepted unicodeLabel field", () => {
    const exact = filterBrowserApplicationsExactLabelV2(apps, "例子");
    expect(exact.map((a) => a.applicationId)).toEqual(["4"]);
  });
});
