/**
 * RIH-FCAST-DATA-04 — Immutable December real-data-v2 publication release.
 *
 * December measured counts overlay the accepted November catalog's frozen
 * Modern / Historic / Blend scenarios (no Modern recalibration).
 * Staged / unpublished until a separate activation ticket.
 */

import { createHash } from "node:crypto";
import {
  FORECAST_REAL_DATA_KIND,
  FORECAST_REAL_DATA_SCHEMA_VERSION,
  isForecastRealDataCatalog,
  type ForecastRealDataCatalogView,
  type ForecastRealDataStringView,
} from "@/lib/forecast-real-data";
import {
  FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_KIND,
  FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION,
  sha256Hex,
  stableStringifyForecastRealDataRelease,
  type ForecastRealDataReleaseArtifact,
} from "@/lib/forecast-real-data-release";

export const FORECAST_REAL_DATA_V2_RELEASE_ID =
  "experimental-registration-forecast-real-data-v2" as const;

export const FORECAST_REAL_DATA_V2_RELEASE_STAGING_RELATIVE_DIR =
  ".data/registration-forecast/staging/fcast-data-04";

export const FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_FILENAME =
  "experimental-registration-forecast-real-data-v2.json";

export const FORECAST_REAL_DATA_V2_RELEASE_MANIFEST_FILENAME =
  "release-manifest-real-data-v2.json";

export const FORECAST_REAL_DATA_V2_RELEASE_PRODUCTION_RELATIVE_PATH =
  ".data/registration-forecast/publication/experimental-registration-forecast-real-data-v2.json";

/** Compact committed measured fixture derived from DATA-03 evaluated aggregate. */
export const FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_RELATIVE_PATH =
  "src/lib/fixtures/forecast-real-data-04/measured-demand-panel-com-2026-12-07.json";

export const FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_PIN_RELATIVE_PATH =
  "src/lib/fixtures/forecast-real-data-04/measured-demand-panel-com-2026-12-07.pin.json";

/** Original DATA-03 evaluated aggregate identity (not the compact fixture). */
export const FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256 =
  "91e8627ea5697c679c170c1615300554001a48c05aa9428a7e9d879fda0298c5";

/**
 * Compact fixture SHA — filled after deterministic generation and committed.
 * Tests/loaders require an exact match once published in-repo.
 */
export const FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_EXPECTED_SHA256 =
  "2c6c3590eca3482eb899d060e77dbda9c46dd17d1ea7090e03e4c0a741c3644e";

/**
 * Publication artifact SHA — filled after deterministic generation and committed.
 */
export const FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_EXPECTED_SHA256 =
  "82918cd44231120deb733b913fb096c726e897daf9150fea22322f8bc2858940";

export const FORECAST_REAL_DATA_V2_SNAPSHOT_DATE = "2026-12-07" as const;

export const FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS = 138_839_133;
export const FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS = 89_779_441;
export const FORECAST_REAL_DATA_V2_OVERALL_SOURCE_DOMAINS = 274_748_751;

export const FORECAST_REAL_DATA_V2_SOURCE_COVERAGE_DISCLOSURE =
  "Source coverage update — December 2026. This forecast uses the December 7, 2026 ActiveDNS snapshot, covering approximately 138.8 million observed domains across seven reference TLDs, compared with 89.8 million in the previous November snapshot. Changes in estimated registrations reflect expanded observation coverage and should not be interpreted as equivalent growth in actual registration demand. The forecasting methodology and planning assumptions remain unchanged. Source: ActiveDNS — https://activedns.net/";

export type ForecastRealDataV2ObservationCoverage = {
  panelDeclaredDomains: number;
  priorPanelDeclaredDomains: number;
  panelDeclaredPctChange: number;
  overallSourceDomains: number;
  disclosure: string;
  sourceEvaluatedAggregateSha256: string;
  derivedMeasuredFixtureSha256: string;
};

export type ForecastRealDataV2ReleaseArtifact = Omit<
  ForecastRealDataReleaseArtifact,
  "releaseId"
> & {
  releaseId: typeof FORECAST_REAL_DATA_V2_RELEASE_ID;
  observationCoverage: ForecastRealDataV2ObservationCoverage;
};

export type ForecastRealDataV2ReleaseManifest = {
  schemaVersion: 1;
  kind: "experimental-registration-forecast-real-data-release-manifest";
  status: "staged-unpublished";
  releaseId: typeof FORECAST_REAL_DATA_V2_RELEASE_ID;
  sourceCommit: string;
  generatedAt: string;
  releaseArtifactSha256: string;
  releaseArtifactRelativePath: string;
  approvedTargetLocation: string;
  publicationSchema: {
    schemaVersion: typeof FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION;
    kind: typeof FORECAST_REAL_DATA_RELEASE_KIND;
    releaseId: typeof FORECAST_REAL_DATA_V2_RELEASE_ID;
  };
  sourceIdentities: ForecastRealDataReleaseArtifact["sourceIdentities"] & {
    sourceEvaluatedAggregateSha256: string;
    derivedMeasuredFixtureSha256: string;
    activednsSnapshotDate: typeof FORECAST_REAL_DATA_V2_SNAPSHOT_DATE;
    legacyArchiveReleaseId: "experimental-registration-forecast-real-data-v1";
  };
  observationCoverage: ForecastRealDataV2ObservationCoverage;
  modelCoverage: {
    selectedCurrentStringCount: number;
    modernScenarioCount: number;
    historicScenarioCount: number;
    blendScenarioCount: number;
    adjustedV2EstimatedStringCount: number;
  };
  panel: {
    tlds: string[];
    declaredDomainCount: number;
    priorDeclaredDomainCount: number;
  };
  activationPrerequisites: string[];
  rollback: {
    previousSelector: "real-data-v1";
    previousArtifactRelativePath: string;
    procedure: string[];
  };
  selectorCompatibility: string[];
};

export type CompactMeasuredDemandFixture = {
  kind: "forecast-demand-panel-com-measured-v1";
  schemaVersion: 1;
  manifestId: string;
  snapshotDate: typeof FORECAST_REAL_DATA_V2_SNAPSHOT_DATE;
  sourceName: string;
  sourceUrl: string;
  attribution: string;
  referencePanelTlds: string[];
  sourceEvaluatedAggregateSha256: string;
  observationCoverage: {
    panelDeclaredDomains: number;
    priorPanelDeclaredDomains: number;
    panelDeclaredPctChange: number;
    overallSourceDomains: number;
    note: string;
  };
  strings: Array<{ stringLabel: string; domainCount: number }>;
};

export function contentHashHex(buf: Buffer | string): string {
  return createHash("sha256").update(buf).digest("hex");
}

export function buildCompactMeasuredDemandFixture(options: {
  evaluatedAggregate: {
    strings: Array<{ stringLabel: string; domainCount: number }>;
  };
  sourceEvaluatedAggregateSha256: string;
}): CompactMeasuredDemandFixture {
  if (
    options.sourceEvaluatedAggregateSha256 !==
    FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256
  ) {
    throw new Error("Evaluated aggregate SHA-256 does not match DATA-03 pin");
  }
  const strings = [...options.evaluatedAggregate.strings]
    .map((s) => ({
      stringLabel: s.stringLabel,
      domainCount: s.domainCount,
    }))
    .sort((a, b) => a.stringLabel.localeCompare(b.stringLabel));
  return {
    kind: "forecast-demand-panel-com-measured-v1",
    schemaVersion: 1,
    manifestId: "activedns-demand-panel-com-2026-12-07-data-04",
    snapshotDate: FORECAST_REAL_DATA_V2_SNAPSHOT_DATE,
    sourceName: "ActiveDNS",
    sourceUrl: "https://activedns.net/",
    attribution:
      "Domain list provided by ActiveDNS — https://activedns.net/. Derived aggregate suffix-demand counts only; raw lists are not redistributed.",
    referencePanelTlds: ["net", "org", "info", "biz", "app", "dev", "com"],
    sourceEvaluatedAggregateSha256: options.sourceEvaluatedAggregateSha256,
    observationCoverage: {
      panelDeclaredDomains: FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS,
      priorPanelDeclaredDomains: FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS,
      panelDeclaredPctChange:
        (FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS -
          FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS) /
        FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS,
      overallSourceDomains: FORECAST_REAL_DATA_V2_OVERALL_SOURCE_DOMAINS,
      note: "Declared seven-TLD panel coverage from ActiveDNS monthly lists; not market registration growth.",
    },
    strings,
  };
}

export function stableStringifyCompactMeasuredFixture(
  fixture: CompactMeasuredDemandFixture,
): string {
  return stableStringifyForecastRealDataRelease(fixture);
}

/**
 * Overlay December measured counts onto the November catalog while freezing
 * Modern / Historic / Blend scenario bands (no recalibration).
 */
export function projectDecemberMeasuredOntoNovemberCatalog(options: {
  novemberCatalog: ForecastRealDataCatalogView;
  measuredByLabel: ReadonlyMap<string, number>;
  measuredDemandSourceId: string;
  observationCoverage: ForecastRealDataV2ObservationCoverage;
}): ForecastRealDataCatalogView {
  const { novemberCatalog, measuredByLabel, measuredDemandSourceId, observationCoverage } =
    options;
  if (!isForecastRealDataCatalog(novemberCatalog)) {
    throw new Error("November catalog must be a ForecastRealDataCatalogView");
  }

  const strings: ForecastRealDataStringView[] = novemberCatalog.strings.map((row) => {
    const nextCount = measuredByLabel.has(row.stringLabel)
      ? measuredByLabel.get(row.stringLabel)!
      : null;
    return {
      ...row,
      measuredDomainCount: nextCount,
      // Keep November Modern/Historic/Blend scenarios and top-level scenarios frozen.
      scenarios: row.scenarios ? { ...row.scenarios } : null,
      models: {
        modern: {
          ...row.models.modern,
          scenarios: row.models.modern.scenarios
            ? { ...row.models.modern.scenarios }
            : null,
        },
        historic: {
          ...row.models.historic,
          scenarios: row.models.historic.scenarios
            ? { ...row.models.historic.scenarios }
            : null,
        },
        blend: {
          ...row.models.blend,
          scenarios: row.models.blend.scenarios
            ? { ...row.models.blend.scenarios }
            : null,
        },
      },
    };
  });

  const limitations = [
    FORECAST_REAL_DATA_V2_SOURCE_COVERAGE_DISCLOSURE,
    "Legacy Modern / Historic / Blend scenario bands remain the immutable November estimates; only measured ActiveDNS suffix counts are updated for Adjusted V2.",
    ...novemberCatalog.limitations.filter(
      (line) => !/November 7, 2026 ActiveDNS/i.test(line),
    ),
  ];

  return {
    ...novemberCatalog,
    kind: FORECAST_REAL_DATA_KIND,
    schemaVersion: FORECAST_REAL_DATA_SCHEMA_VERSION,
    snapshotDate: FORECAST_REAL_DATA_V2_SNAPSHOT_DATE,
    activednsSnapshotDate: FORECAST_REAL_DATA_V2_SNAPSHOT_DATE,
    measuredDemandSourceId,
    sourcePreviewSha256: measuredDemandSourceId,
    sourceAggregateSha256: measuredDemandSourceId,
    disclaimer: [
      novemberCatalog.disclaimer,
      FORECAST_REAL_DATA_V2_SOURCE_COVERAGE_DISCLOSURE,
    ].join(" "),
    limitations: [...new Set(limitations)],
    strings,
    methodologySummary: [
      novemberCatalog.methodologySummary,
      observationCoverage.disclosure,
    ].join(" "),
  };
}

export function buildForecastRealDataV2ReleaseArtifact(options: {
  catalog: ForecastRealDataCatalogView;
  sourceCommit: string;
  applicationsSnapshotId: string;
  contentionSnapshotId: string;
  activednsAggregateSha256: string;
  historicCohortKind: string;
  historicCohortSize: number;
  observationCoverage: ForecastRealDataV2ObservationCoverage;
  generatedAt?: string;
}): ForecastRealDataV2ReleaseArtifact {
  if (!isForecastRealDataCatalog(options.catalog)) {
    throw new Error("Real-data-v2 release requires a ForecastRealDataCatalogView");
  }
  if (options.applicationsSnapshotId !== FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT) {
    throw new Error(
      `Applications snapshot must be ${FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT}`,
    );
  }
  if (options.contentionSnapshotId !== FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT) {
    throw new Error(
      `Contention snapshot must be ${FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT}`,
    );
  }
  if (
    options.activednsAggregateSha256 !==
    options.observationCoverage.derivedMeasuredFixtureSha256
  ) {
    throw new Error("Release aggregate SHA must equal derived measured fixture SHA");
  }
  if (
    options.observationCoverage.sourceEvaluatedAggregateSha256 !==
    FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256
  ) {
    throw new Error("Source evaluated aggregate SHA mismatch");
  }
  if (options.catalog.snapshotDate !== FORECAST_REAL_DATA_V2_SNAPSHOT_DATE) {
    throw new Error("Catalog snapshotDate must be 2026-12-07");
  }
  if (options.catalog.measuredDemandSourceId !== options.activednsAggregateSha256) {
    throw new Error("Catalog measuredDemandSourceId must match aggregate SHA");
  }
  if (options.historicCohortSize < 8) {
    throw new Error("Historic cohort size below minimum for real-data-v2 release");
  }

  return {
    schemaVersion: FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION,
    kind: FORECAST_REAL_DATA_RELEASE_KIND,
    status: "staged-unpublished",
    releaseId: FORECAST_REAL_DATA_V2_RELEASE_ID,
    sourceCommit: options.sourceCommit,
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    sourceIdentities: {
      applicationsSnapshotId: options.applicationsSnapshotId,
      contentionSnapshotId: options.contentionSnapshotId,
      activednsAggregateSha256: options.activednsAggregateSha256,
      historicCohortKind: options.historicCohortKind,
      historicCohortSize: options.historicCohortSize,
    },
    observationCoverage: options.observationCoverage,
    catalog: options.catalog,
  };
}

export function buildForecastRealDataV2ReleaseManifest(options: {
  sourceCommit: string;
  generatedAt: string;
  releaseArtifactSha256: string;
  sourceIdentities: ForecastRealDataV2ReleaseArtifact["sourceIdentities"];
  observationCoverage: ForecastRealDataV2ObservationCoverage;
  modelCoverage: ForecastRealDataV2ReleaseManifest["modelCoverage"];
  panelTlds: string[];
}): ForecastRealDataV2ReleaseManifest {
  return {
    schemaVersion: 1,
    kind: "experimental-registration-forecast-real-data-release-manifest",
    status: "staged-unpublished",
    releaseId: FORECAST_REAL_DATA_V2_RELEASE_ID,
    sourceCommit: options.sourceCommit,
    generatedAt: options.generatedAt,
    releaseArtifactSha256: options.releaseArtifactSha256,
    releaseArtifactRelativePath: `${FORECAST_REAL_DATA_V2_RELEASE_STAGING_RELATIVE_DIR}/${FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_FILENAME}`,
    approvedTargetLocation: FORECAST_REAL_DATA_V2_RELEASE_PRODUCTION_RELATIVE_PATH,
    publicationSchema: {
      schemaVersion: FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION,
      kind: FORECAST_REAL_DATA_RELEASE_KIND,
      releaseId: FORECAST_REAL_DATA_V2_RELEASE_ID,
    },
    sourceIdentities: {
      ...options.sourceIdentities,
      sourceEvaluatedAggregateSha256:
        options.observationCoverage.sourceEvaluatedAggregateSha256,
      derivedMeasuredFixtureSha256:
        options.observationCoverage.derivedMeasuredFixtureSha256,
      activednsSnapshotDate: FORECAST_REAL_DATA_V2_SNAPSHOT_DATE,
      legacyArchiveReleaseId: "experimental-registration-forecast-real-data-v1",
    },
    observationCoverage: options.observationCoverage,
    modelCoverage: options.modelCoverage,
    panel: {
      tlds: [...options.panelTlds],
      declaredDomainCount: FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS,
      priorDeclaredDomainCount: FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS,
    },
    activationPrerequisites: [
      "Merge and deploy approved DATA-04 source that embeds real-data-v2 SHA pins",
      "Keep real-data-v1 November artifact installed and SHA-verified",
      "Install real-data-v2 artifact at approvedTargetLocation and verify SHA-256",
      "Deploy first with RIH_FORECAST_PUBLICATION_RELEASE=real-data-v1 still selected",
      "Then activate RIH_FORECAST_PUBLICATION_RELEASE=real-data-v2 deliberately",
      "Keep RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2",
      "Keep RIH_FORECAST_PUBLICATION_ENABLED=1 and RIH_FORECAST_LOCAL_PREVIEW=0",
      "Keep RIH_FORECAST_ADJUSTED_V2_PREVIEW unset/disabled",
      "Verify December primary V2 and November Legacy archive before persisting",
    ],
    rollback: {
      previousSelector: "real-data-v1",
      previousArtifactRelativePath:
        ".data/registration-forecast/publication/experimental-registration-forecast-real-data-v1.json",
      procedure: [
        "Set RIH_FORECAST_PUBLICATION_RELEASE=real-data-v1",
        "Keep RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2",
        "Confirm November artifact SHA-256 is still aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c",
        "Restart only registry-intelligence-hub if required by host env reload conventions",
        "Confirm /forecast returns November Adjusted V2 estimates and /forecast/legacy remains November Modern/Historic/Blend",
      ],
    },
    selectorCompatibility: [
      "real-data-v2 is intended with RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2",
      "When primary experience is legacy, loaders serve the November real-data-v1 archive on /forecast to avoid mixed-snapshot Modern/Historic/Blend views",
      "/forecast/legacy* always resolves to the immutable November real-data-v1 catalog when publication is enabled",
      "RIH_FORECAST_ADJUSTED_V2_PREVIEW remains an independent development gate",
    ],
  };
}

/** True when the catalog/provenance is the December real-data-v2 evidence set. */
export function isDecemberRealDataV2Evidence(input: {
  snapshotDate?: string;
  measuredDemandSourceId?: string;
}): boolean {
  if (input.snapshotDate !== FORECAST_REAL_DATA_V2_SNAPSHOT_DATE) return false;
  if (
    FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_EXPECTED_SHA256.startsWith("PLACEHOLDER")
  ) {
    return true;
  }
  if (!input.measuredDemandSourceId) return true;
  return input.measuredDemandSourceId === FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_EXPECTED_SHA256;
}

export function isForecastRealDataV2ReleaseArtifact(
  value: unknown,
): value is ForecastRealDataV2ReleaseArtifact {
  if (!value || typeof value !== "object") return false;
  const doc = value as ForecastRealDataV2ReleaseArtifact;
  return (
    doc.schemaVersion === FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION &&
    doc.kind === FORECAST_REAL_DATA_RELEASE_KIND &&
    doc.status === "staged-unpublished" &&
    doc.releaseId === FORECAST_REAL_DATA_V2_RELEASE_ID &&
    !!doc.observationCoverage &&
    !!doc.catalog &&
    isForecastRealDataCatalog(doc.catalog)
  );
}

export function projectCatalogFromRealDataV2Release(
  release: ForecastRealDataV2ReleaseArtifact,
): ForecastRealDataCatalogView {
  return release.catalog;
}

export function serializeForecastRealDataV2Release(
  release: ForecastRealDataV2ReleaseArtifact,
): string {
  return stableStringifyForecastRealDataRelease(release);
}

export function hashForecastRealDataV2Release(
  release: ForecastRealDataV2ReleaseArtifact,
): string {
  return sha256Hex(serializeForecastRealDataV2Release(release));
}
