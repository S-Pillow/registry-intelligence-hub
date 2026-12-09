import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildGodaddyPortfolioViewModel,
  computeJaccardOverlap,
  GODADDY_FOCAL_APPLICANT_LEGAL_NAME,
  GODADDY_ORG_KEY,
  sumEstimatedPortfolioDum,
  type GodaddyForecastStringJoin,
} from "@/lib/godaddy-portfolio-intelligence";
import { loadEvaluatedMainRspArtifact } from "@/lib/icann-evaluated-rsp";
import { loadParticipantOverlays } from "@/lib/participant-intelligence-server";
import { loadOrganizationConcentrationModel } from "@/lib/organization-concentration-server";
import { loadOrganizationContentionPairModel } from "@/lib/organization-contention-pairs-server";
import { loadForecastAdjustedV2Catalog } from "@/lib/forecast-adjusted-demand-v2-server";
import { buildBrowserApplicationPayloadFromPublicationV2 } from "@/lib/registry-application-payload-v2";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";
import type { ContentionMembershipSnapshotV1 } from "@/reveal-day-2026/contention-membership-types";
import type { Registry2026PublicationV2 } from "@/reveal-day-2026/publication-v2-types";

const WORKSPACE = process.cwd();
const PUBLICATION_PATH = join(
  WORKSPACE,
  ".data/reveal-2026/publications/aps-applications-2.0.0.snapshot.json",
);
const CONTENTION_PATH = join(
  WORKSPACE,
  ".data/reveal-2026/publications/aps-contention-1.0.0.snapshot.json",
);

async function loadLiveDocument(): Promise<RegistryApplicationsDocumentV2> {
  const publication = JSON.parse(
    await readFile(PUBLICATION_PATH, "utf8"),
  ) as Registry2026PublicationV2;
  const contention = JSON.parse(
    await readFile(CONTENTION_PATH, "utf8"),
  ) as ContentionMembershipSnapshotV1;
  return buildBrowserApplicationPayloadFromPublicationV2(publication, { contention });
}

describe("godaddy-portfolio-intelligence math", () => {
  it("computes Jaccard overlap with a positive union", () => {
    expect(computeJaccardOverlap(5, 10, 10)).toBe(0.3333);
    expect(computeJaccardOverlap(0, 0, 0)).toBeNull();
  });

  it("sums estimated DUM only and ignores missing/unmatched as zero contributors", () => {
    const joins: GodaddyForecastStringJoin[] = [
      {
        selectedCurrentString: "hub",
        forecastStatus: "estimated",
        estimatedDum: { low: 100, middle: 200, high: 300 },
        contestedAtForecast: true,
        forecastHref: "/forecast/hub",
        statusNote: "ok",
      },
      {
        selectedCurrentString: "app",
        forecastStatus: "estimated",
        estimatedDum: { low: 10, middle: 20, high: 30 },
        contestedAtForecast: false,
        forecastHref: "/forecast/app",
        statusNote: "ok",
      },
      {
        selectedCurrentString: "brandy",
        forecastStatus: "excluded_brand",
        estimatedDum: null,
        contestedAtForecast: null,
        forecastHref: null,
        statusNote: "brand",
      },
      {
        selectedCurrentString: "missing",
        forecastStatus: "unmatched",
        estimatedDum: null,
        contestedAtForecast: null,
        forecastHref: null,
        statusNote: "unmatched",
      },
    ];
    expect(sumEstimatedPortfolioDum(joins)).toEqual({ low: 110, middle: 220, high: 330 });
  });

  it("does not treat missing estimates as zero in the sum helper (they are skipped)", () => {
    const joins: GodaddyForecastStringJoin[] = [
      {
        selectedCurrentString: "x",
        forecastStatus: "demand_unavailable",
        estimatedDum: null,
        contestedAtForecast: null,
        forecastHref: null,
        statusNote: "missing",
      },
    ];
    expect(sumEstimatedPortfolioDum(joins)).toEqual({ low: 0, middle: 0, high: 0 });
  });
});

describe("godaddy-portfolio-intelligence live composition", () => {
  it("builds focal Registry Services portfolio with confirmed org boundaries", async () => {
    const [document, overlays, organizationConcentration, organizationContentionPairs, forecastResult] =
      await Promise.all([
        loadLiveDocument(),
        loadParticipantOverlays(WORKSPACE),
        loadOrganizationConcentrationModel().catch(() => null),
        loadOrganizationContentionPairModel().catch(() => null),
        loadForecastAdjustedV2Catalog({ access: "primary" }).catch(() => ({ status: "disabled" as const })),
      ]);

    const forecastCatalog = forecastResult.status === "ok" ? forecastResult.catalog : null;
    const officialSetCount =
      document.contentionOverlay.status === "available"
        ? document.contentionOverlay.officialContentionSetCount
        : organizationConcentration?.coverage.officialContentionSets ?? null;

    const model = buildGodaddyPortfolioViewModel({
      document,
      overlays,
      rspArtifact: loadEvaluatedMainRspArtifact(),
      organizationConcentration,
      organizationContentionPairs,
      forecastCatalog,
      officialContentionSetCount: officialSetCount,
    });

    expect(model.focalApplicantLegalName).toBe(GODADDY_FOCAL_APPLICANT_LEGAL_NAME);
    expect(model.composition.applicationsFiled).toBeGreaterThan(0);
    expect(model.composition.distinctSelectedCurrentStrings).toBeGreaterThan(0);
    expect(model.composition.distinctSelectedCurrentStrings).toBeLessThanOrEqual(
      model.composition.applicationsFiled,
    );
    expect(model.composition.applicationsInOfficialInitialContention).toBeLessThanOrEqual(
      model.composition.applicationsFiled,
    );

    // Exposure and footprint use positive denominators or null.
    if (model.composition.applicationsFiled > 0) {
      expect(
        model.composition.portfolioExposureShare === null ||
          (model.composition.portfolioExposureShare >= 0 &&
            model.composition.portfolioExposureShare <= 1),
      ).toBe(true);
    }

    // Identity: focal always present; org only when confirmed snapshot available.
    expect(model.scope.includedLegalEntities.some((e) => e.role === "focal")).toBe(true);
    if (model.scope.organizationAvailable) {
      expect(model.scope.mode).toBe("focal-plus-confirmed-org");
      expect(model.hrefs.organizationProfile).toContain(GODADDY_ORG_KEY);
    } else {
      expect(model.scope.limitation).toBeTruthy();
      expect(model.scope.mode).toBe("focal-applicant");
    }

    // Replacement strings: selected/current count must not double-count alternatives.
    expect(model.explorerRows.length).toBe(model.composition.applicationsFiled);

    // Forecast: missing estimates are not coerced into totals as zeros via estimated rows.
    if (model.forecast.status === "available" && model.forecast.totals) {
      expect(model.forecast.estimatedStringCount + model.forecast.unestimatedStringCount).toBe(
        model.forecast.includedDistinctStrings,
      );
      expect(model.forecast.totals.low).toBeLessThanOrEqual(model.forecast.totals.middle);
      expect(model.forecast.totals.middle).toBeLessThanOrEqual(model.forecast.totals.high);
      // Page model omits per-string joins; explorer carries estimated middle only when present.
      for (const row of model.explorerRows) {
        if (row.forecastStatus !== "estimated") {
          expect(row.estimatedDumMiddle).toBeNull();
        }
      }
    }

    // Counterparts keep Applicant and Organization measures separate.
    expect(model.applicantCounterparts.every((c) => c.kind === "applicant")).toBe(true);
    expect(model.organizationCounterparts.every((c) => c.kind === "organization")).toBe(true);
    for (const row of [...model.applicantCounterparts, ...model.organizationCounterparts]) {
      if (row.jaccard != null) {
        expect(row.jaccard).toBeGreaterThanOrEqual(0);
        expect(row.jaccard).toBeLessThanOrEqual(1);
        const expected = computeJaccardOverlap(
          row.sharedSetCount,
          row.focalSetCount,
          row.counterpartSetCount,
        );
        expect(row.jaccard).toBe(expected);
      }
    }
  });

  it("falls back to focal-only when Organization concentration is unavailable", async () => {
    const [document, overlays] = await Promise.all([
      loadLiveDocument(),
      loadParticipantOverlays(WORKSPACE),
    ]);
    const model = buildGodaddyPortfolioViewModel({
      document,
      overlays,
      rspArtifact: loadEvaluatedMainRspArtifact(),
      organizationConcentration: null,
      organizationContentionPairs: null,
      forecastCatalog: null,
      officialContentionSetCount:
        document.contentionOverlay.status === "available"
          ? document.contentionOverlay.officialContentionSetCount
          : null,
    });
    expect(model.scope.mode).toBe("focal-applicant");
    expect(model.scope.limitation).toMatch(/Organization/i);
    expect(model.organizationCounterparts).toEqual([]);
    expect(model.forecast.status).toBe("unavailable");
    expect(model.composition.applicationsFiled).toBeGreaterThan(0);
  });
});
