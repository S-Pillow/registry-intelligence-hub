/**
 * RIH-FCAST-DATA-PROD — Immutable real-data production release artifact.
 *
 * Built from the accepted SCD / ActiveDNS / GA-anchored Historic catalog.
 * Production activation uses an explicit release selector; v1 remains the
 * rollback choice. Never redistributes raw ActiveDNS lists.
 */

import { createHash } from "node:crypto";
import {
  FORECAST_REAL_DATA_KIND,
  FORECAST_REAL_DATA_SCHEMA_VERSION,
  isForecastRealDataCatalog,
  type ForecastRealDataCatalogView,
} from "@/lib/forecast-real-data";
import { FORECAST_RELEASE_PRODUCTION_RELATIVE_PATH } from "@/lib/forecast-publication-release";
import { stableStringifyForecastCandidate } from "@/lib/forecast-publication-candidate";

export const FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION = 1 as const;
export const FORECAST_REAL_DATA_RELEASE_KIND =
  "experimental-registration-forecast-real-data-release" as const;
export const FORECAST_REAL_DATA_RELEASE_ID =
  "experimental-registration-forecast-real-data-v1" as const;

export const FORECAST_REAL_DATA_RELEASE_STAGING_RELATIVE_DIR =
  ".data/registration-forecast/staging/fcast-data-prod";

export const FORECAST_REAL_DATA_RELEASE_ARTIFACT_FILENAME =
  "experimental-registration-forecast-real-data-v1.json";

export const FORECAST_REAL_DATA_RELEASE_MANIFEST_FILENAME =
  "release-manifest-real-data-v1.json";

/** Approved host install path relative to hub cwd. */
export const FORECAST_REAL_DATA_RELEASE_PRODUCTION_RELATIVE_PATH =
  ".data/registration-forecast/publication/experimental-registration-forecast-real-data-v1.json";

/**
 * Byte-level pin for the accepted real-data production release artifact.
 * Updated only when generation intentionally changes.
 */
export const FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256 =
  "aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c";

/** Accepted ActiveDNS seven-TLD aggregate identity. */
export const FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256 =
  "70d5b83733de86f8b9253b40f590e84fcefcecae9a72cc8495fc8aa2ce5d35a1";

export const FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT =
  "snap-aps-2026-applications-string-confirmation-v1";

export const FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT =
  "snap-aps-2026-contention-string-confirmation-v1";

export const FORECAST_PUBLICATION_RELEASE_SELECTOR_ENV =
  "RIH_FORECAST_PUBLICATION_RELEASE" as const;

export type ForecastPublicationReleaseSelector =
  | "v1"
  | "real-data-v1"
  | "real-data-v2";

export type ForecastRealDataReleaseArtifact = {
  schemaVersion: typeof FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION;
  kind: typeof FORECAST_REAL_DATA_RELEASE_KIND;
  status: "staged-unpublished";
  releaseId: typeof FORECAST_REAL_DATA_RELEASE_ID;
  sourceCommit: string;
  generatedAt: string;
  sourceIdentities: {
    applicationsSnapshotId: string;
    contentionSnapshotId: string;
    activednsAggregateSha256: string;
    historicCohortKind: string;
    historicCohortSize: number;
  };
  catalog: ForecastRealDataCatalogView;
};

export type ForecastRealDataReleaseManifest = {
  schemaVersion: 1;
  kind: "experimental-registration-forecast-real-data-release-manifest";
  status: "staged-unpublished";
  releaseId: typeof FORECAST_REAL_DATA_RELEASE_ID;
  sourceCommit: string;
  generatedAt: string;
  releaseArtifactSha256: string;
  releaseArtifactRelativePath: string;
  approvedTargetLocation: string;
  publicationSchema: {
    schemaVersion: typeof FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION;
    kind: typeof FORECAST_REAL_DATA_RELEASE_KIND;
    releaseId: typeof FORECAST_REAL_DATA_RELEASE_ID;
  };
  sourceIdentities: ForecastRealDataReleaseArtifact["sourceIdentities"];
  modelCoverage: {
    selectedCurrentStringCount: number;
    modernScenarioCount: number;
    historicScenarioCount: number;
    blendScenarioCount: number;
  };
  activationPrerequisites: string[];
  rollback: {
    previousArtifactRelativePath: string;
    procedure: string[];
  };
};

export function sha256Hex(buf: Buffer | string): string {
  return createHash("sha256").update(buf).digest("hex");
}

export function stableStringifyForecastRealDataRelease(value: unknown): string {
  return stableStringifyForecastCandidate(value);
}

export function parseForecastPublicationReleaseSelector(
  env: NodeJS.ProcessEnv = process.env,
): ForecastPublicationReleaseSelector {
  const raw = env[FORECAST_PUBLICATION_RELEASE_SELECTOR_ENV]?.trim().toLowerCase();
  if (
    raw === "real-data-v2" ||
    raw === "experimental-registration-forecast-real-data-v2"
  ) {
    return "real-data-v2";
  }
  if (raw === "real-data-v1" || raw === "real-data" || raw === FORECAST_REAL_DATA_RELEASE_ID) {
    return "real-data-v1";
  }
  return "v1";
}

export function resolveForecastPublicationArtifactPathForSelector(
  cwd: string,
  env: NodeJS.ProcessEnv = process.env,
): { selector: ForecastPublicationReleaseSelector; absolutePath: string } {
  const override = env.RIH_FORECAST_PUBLICATION_PATH?.trim();
  if (override) {
    const absolutePath = override.startsWith("/") ? override : `${cwd}/${override}`;
    // Path override still honors selector for validation branch when set.
    return {
      selector: parseForecastPublicationReleaseSelector(env),
      absolutePath,
    };
  }
  const selector = parseForecastPublicationReleaseSelector(env);
  if (selector === "real-data-v2") {
    return {
      selector,
      absolutePath: `${cwd}/.data/registration-forecast/publication/experimental-registration-forecast-real-data-v2.json`,
    };
  }
  if (selector === "real-data-v1") {
    return {
      selector,
      absolutePath: `${cwd}/${FORECAST_REAL_DATA_RELEASE_PRODUCTION_RELATIVE_PATH}`,
    };
  }
  return {
    selector: "v1",
    absolutePath: `${cwd}/${FORECAST_RELEASE_PRODUCTION_RELATIVE_PATH}`,
  };
}

export function buildForecastRealDataReleaseArtifact(options: {
  catalog: ForecastRealDataCatalogView;
  sourceCommit: string;
  applicationsSnapshotId: string;
  contentionSnapshotId: string;
  activednsAggregateSha256: string;
  historicCohortKind: string;
  historicCohortSize: number;
  generatedAt?: string;
}): ForecastRealDataReleaseArtifact {
  if (!isForecastRealDataCatalog(options.catalog)) {
    throw new Error("Real-data release requires a ForecastRealDataCatalogView");
  }
  if (options.catalog.kind !== FORECAST_REAL_DATA_KIND) {
    throw new Error("Catalog kind mismatch for real-data release");
  }
  if (options.catalog.schemaVersion !== FORECAST_REAL_DATA_SCHEMA_VERSION) {
    throw new Error("Catalog schemaVersion mismatch for real-data release");
  }
  if (options.applicationsSnapshotId !== FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT) {
    throw new Error(
      `Applications snapshot must be ${FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT}`,
    );
  }
  if (options.activednsAggregateSha256 !== FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256) {
    throw new Error("ActiveDNS aggregate SHA-256 does not match the accepted DATA-02 pin");
  }
  if (options.historicCohortSize < 8) {
    throw new Error("Historic cohort size below minimum for real-data release");
  }

  // Production packaging: strip development access banners from the catalog copy.
  const catalog: ForecastRealDataCatalogView = {
    ...options.catalog,
    // Ensure experimental classifications survive packaging.
    modelAvailability: { ...options.catalog.modelAvailability },
    modelNotes: { ...options.catalog.modelNotes },
  };

  return {
    schemaVersion: FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION,
    kind: FORECAST_REAL_DATA_RELEASE_KIND,
    status: "staged-unpublished",
    releaseId: FORECAST_REAL_DATA_RELEASE_ID,
    sourceCommit: options.sourceCommit,
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    sourceIdentities: {
      applicationsSnapshotId: options.applicationsSnapshotId,
      contentionSnapshotId: options.contentionSnapshotId,
      activednsAggregateSha256: options.activednsAggregateSha256,
      historicCohortKind: options.historicCohortKind,
      historicCohortSize: options.historicCohortSize,
    },
    catalog,
  };
}

export function buildForecastRealDataReleaseManifest(options: {
  sourceCommit: string;
  generatedAt: string;
  releaseArtifactSha256: string;
  sourceIdentities: ForecastRealDataReleaseArtifact["sourceIdentities"];
  modelCoverage: ForecastRealDataReleaseManifest["modelCoverage"];
}): ForecastRealDataReleaseManifest {
  return {
    schemaVersion: 1,
    kind: "experimental-registration-forecast-real-data-release-manifest",
    status: "staged-unpublished",
    releaseId: FORECAST_REAL_DATA_RELEASE_ID,
    sourceCommit: options.sourceCommit,
    generatedAt: options.generatedAt,
    releaseArtifactSha256: options.releaseArtifactSha256,
    releaseArtifactRelativePath: `${FORECAST_REAL_DATA_RELEASE_STAGING_RELATIVE_DIR}/${FORECAST_REAL_DATA_RELEASE_ARTIFACT_FILENAME}`,
    approvedTargetLocation: FORECAST_REAL_DATA_RELEASE_PRODUCTION_RELATIVE_PATH,
    publicationSchema: {
      schemaVersion: FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION,
      kind: FORECAST_REAL_DATA_RELEASE_KIND,
      releaseId: FORECAST_REAL_DATA_RELEASE_ID,
    },
    sourceIdentities: options.sourceIdentities,
    modelCoverage: options.modelCoverage,
    activationPrerequisites: [
      "Deploy matching source commit that embeds this release SHA pin",
      "Install real-data artifact at approvedTargetLocation and verify SHA-256",
      "Keep v1 artifact in place for rollback (do not overwrite/delete)",
      "Set RIH_FORECAST_PUBLICATION_RELEASE=real-data-v1 deliberately",
      "Keep RIH_FORECAST_PUBLICATION_ENABLED=1",
      "Keep RIH_FORECAST_LOCAL_PREVIEW unset/0 and NODE_ENV=production",
      "Confirm Modern/Blend remain experimental and Historic remains a shared benchmark",
    ],
    rollback: {
      previousArtifactRelativePath: FORECAST_RELEASE_PRODUCTION_RELATIVE_PATH,
      procedure: [
        "Set RIH_FORECAST_PUBLICATION_RELEASE=v1 (or unset) to reselect the v1 loader",
        "Confirm v1 artifact SHA-256 is still 748a691d4d38fef346e56bcfbc2b084d0f1788b4f7d038b7516b631a3f3cb383",
        "Restart only registry-intelligence-hub if required by host env reload conventions",
        "Confirm /forecast returns the prior mid-panel experimental catalog",
      ],
    },
  };
}

export function isForecastRealDataReleaseArtifact(
  value: unknown,
): value is ForecastRealDataReleaseArtifact {
  if (!value || typeof value !== "object") return false;
  const doc = value as ForecastRealDataReleaseArtifact;
  return (
    doc.schemaVersion === FORECAST_REAL_DATA_RELEASE_SCHEMA_VERSION &&
    doc.kind === FORECAST_REAL_DATA_RELEASE_KIND &&
    doc.status === "staged-unpublished" &&
    doc.releaseId === FORECAST_REAL_DATA_RELEASE_ID &&
    !!doc.catalog &&
    isForecastRealDataCatalog(doc.catalog)
  );
}

export function projectCatalogFromRealDataRelease(
  release: ForecastRealDataReleaseArtifact,
): ForecastRealDataCatalogView {
  return release.catalog;
}

export function summarizeRealDataReleaseCoverage(catalog: ForecastRealDataCatalogView): {
  selectedCurrentStringCount: number;
  modernScenarioCount: number;
  historicScenarioCount: number;
  blendScenarioCount: number;
} {
  return {
    selectedCurrentStringCount: catalog.applicationCoverage.selectedCurrentStringCount,
    modernScenarioCount: catalog.strings.filter((s) => s.models.modern.scenarios != null).length,
    historicScenarioCount: catalog.strings.filter((s) => s.models.historic.scenarios != null)
      .length,
    blendScenarioCount: catalog.strings.filter((s) => s.models.blend.scenarios != null).length,
  };
}
