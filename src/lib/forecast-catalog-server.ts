/**
 * Server-only forecast catalog loader (RIH-FCAST-06 / 06A / 07A).
 *
 * Access modes:
 * - Local preview: NODE_ENV=development + RIH_FORECAST_LOCAL_PREVIEW=1
 *   → unpublished candidate (SHA-pinned) or derive from accepted preview
 * - Production publication: RIH_FORECAST_PUBLICATION_ENABLED=1 (any NODE_ENV)
 *   → approved release artifact only (fail-closed; never falls back to local preview)
 *
 * Never exposes absolute host paths to the browser view model.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import {
  FORECAST_LOCAL_PREVIEW_EXPECTED_SHA256,
  FORECAST_LOCAL_PREVIEW_EXPECTED_SOURCE_AGGREGATE_SHA256,
  FORECAST_LOCAL_PREVIEW_RELATIVE_PATH,
  isForecastLocalPreviewEnabled,
} from "@/lib/forecast-local-preview";
import { validateForecastPreviewDocument, sha256Hex } from "@/lib/forecast-local-preview-server";
import { isForecastPublicationEnabled } from "@/lib/forecast-publication-gate";
import {
  FORECAST_PUBLICATION_CANDIDATE_EXPECTED_SHA256,
  FORECAST_PUBLICATION_CANDIDATE_RELATIVE_PATH,
  buildForecastPublicationCandidate,
  projectForecastCatalogView,
  stableStringifyForecastCandidate,
  type ForecastCatalogView,
  type ForecastPublicationCandidate,
} from "@/lib/forecast-publication-candidate";
import type { ForecastRealDataCatalogView } from "@/lib/forecast-real-data";
import {
  FORECAST_RELEASE_ARTIFACT_EXPECTED_SHA256,
  isForecastReleaseArtifact,
  projectForecastCatalogViewFromRelease,
} from "@/lib/forecast-publication-release";
import {
  FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_PRODUCTION_RELATIVE_PATH,
  isForecastRealDataReleaseArtifact,
  parseForecastPublicationReleaseSelector,
  projectCatalogFromRealDataRelease,
  resolveForecastPublicationArtifactPathForSelector,
} from "@/lib/forecast-real-data-release";
import {
  FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_EXPECTED_SHA256,
  FORECAST_REAL_DATA_V2_SNAPSHOT_DATE,
  FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256,
  isForecastRealDataV2ReleaseArtifact,
  projectCatalogFromRealDataV2Release,
} from "@/lib/forecast-real-data-v2-release";
import { isForecastPrimaryAdjustedV2 } from "@/lib/forecast-primary-experience";

export type LoadForecastCatalogResult =
  | {
      status: "ok";
      catalog: ForecastCatalogView | ForecastRealDataCatalogView;
      candidateSha256: string;
      mode: "local-preview" | "production-release" | "real-data" | "production-real-data";
    }
  | { status: "disabled" }
  | { status: "error"; reason: string };

function isPublicationCandidate(value: unknown): value is ForecastPublicationCandidate {
  if (!value || typeof value !== "object") return false;
  const doc = value as ForecastPublicationCandidate;
  return (
    doc.schemaVersion === 1 &&
    doc.kind === "experimental-registration-forecast-publication-candidate" &&
    doc.status === "unpublished-candidate" &&
    Array.isArray(doc.strings)
  );
}

function isMissingFileError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as NodeJS.ErrnoException).code === "ENOENT"
  );
}

async function loadAcceptedPreview(cwd: string): Promise<{
  raw: Buffer;
  doc: ReturnType<typeof validateForecastPreviewDocument>;
}> {
  const absolutePath = path.resolve(cwd, FORECAST_LOCAL_PREVIEW_RELATIVE_PATH);
  const raw = await readFile(absolutePath);
  const parsed = JSON.parse(raw.toString("utf8")) as unknown;
  const doc = validateForecastPreviewDocument(parsed, {
    expectedPreviewSha256: FORECAST_LOCAL_PREVIEW_EXPECTED_SHA256,
    expectedSourceAggregateSha256: FORECAST_LOCAL_PREVIEW_EXPECTED_SOURCE_AGGREGATE_SHA256,
    rawBytes: raw,
  });
  return { raw, doc };
}

export async function buildAndOptionallyWritePublicationCandidate(options?: {
  cwd?: string;
  write?: boolean;
}): Promise<{ candidate: ForecastPublicationCandidate; sha256: string; wrote: boolean }> {
  const cwd = options?.cwd ?? process.cwd();
  const { raw, doc } = await loadAcceptedPreview(cwd);
  const candidate = buildForecastPublicationCandidate({
    preview: doc,
    sourcePreviewSha256: sha256Hex(raw),
  });
  const serialized = stableStringifyForecastCandidate(candidate);
  const sha256 = createHash("sha256").update(serialized).digest("hex");
  let wrote = false;
  if (options?.write) {
    const outPath = path.resolve(cwd, FORECAST_PUBLICATION_CANDIDATE_RELATIVE_PATH);
    await mkdir(path.dirname(outPath), { recursive: true });
    await writeFile(outPath, serialized, "utf8");
    wrote = true;
  }
  return { candidate, sha256, wrote };
}

function acceptCandidateBytes(rawCandidate: Buffer): LoadForecastCatalogResult {
  const fileSha = sha256Hex(rawCandidate);
  if (fileSha !== FORECAST_PUBLICATION_CANDIDATE_EXPECTED_SHA256) {
    return { status: "error", reason: "Publication candidate SHA-256 mismatch" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawCandidate.toString("utf8")) as unknown;
  } catch {
    return { status: "error", reason: "Publication candidate malformed" };
  }

  if (!isPublicationCandidate(parsed)) {
    return { status: "error", reason: "Publication candidate malformed" };
  }
  if (
    parsed.sourcePreviewSha256 !== FORECAST_LOCAL_PREVIEW_EXPECTED_SHA256 ||
    parsed.sourceAggregateSha256 !== FORECAST_LOCAL_PREVIEW_EXPECTED_SOURCE_AGGREGATE_SHA256
  ) {
    return { status: "error", reason: "Publication candidate source hash mismatch" };
  }

  return {
    status: "ok",
    catalog: projectForecastCatalogView(parsed),
    candidateSha256: fileSha,
    mode: "local-preview",
  };
}

function acceptV1ReleaseBytes(rawRelease: Buffer): LoadForecastCatalogResult {
  const fileSha = sha256Hex(rawRelease);
  if (fileSha !== FORECAST_RELEASE_ARTIFACT_EXPECTED_SHA256) {
    return { status: "error", reason: "Forecast release artifact SHA-256 mismatch" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawRelease.toString("utf8")) as unknown;
  } catch {
    return { status: "error", reason: "Forecast release artifact malformed" };
  }

  if (!isForecastReleaseArtifact(parsed)) {
    return { status: "error", reason: "Forecast release artifact malformed" };
  }
  if (
    parsed.sourcePreviewSha256 !== FORECAST_LOCAL_PREVIEW_EXPECTED_SHA256 ||
    parsed.sourceAggregateSha256 !== FORECAST_LOCAL_PREVIEW_EXPECTED_SOURCE_AGGREGATE_SHA256 ||
    parsed.sourceCandidateSha256 !== FORECAST_PUBLICATION_CANDIDATE_EXPECTED_SHA256
  ) {
    return { status: "error", reason: "Forecast release artifact source hash mismatch" };
  }

  return {
    status: "ok",
    catalog: projectForecastCatalogViewFromRelease(parsed),
    candidateSha256: fileSha,
    mode: "production-release",
  };
}

function acceptRealDataReleaseBytes(rawRelease: Buffer): LoadForecastCatalogResult {
  const fileSha = sha256Hex(rawRelease);
  if (fileSha !== FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256) {
    return { status: "error", reason: "Real-data forecast release artifact SHA-256 mismatch" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawRelease.toString("utf8")) as unknown;
  } catch {
    return { status: "error", reason: "Real-data forecast release artifact malformed" };
  }

  if (!isForecastRealDataReleaseArtifact(parsed)) {
    return { status: "error", reason: "Real-data forecast release artifact malformed" };
  }
  if (
    parsed.sourceIdentities.activednsAggregateSha256 !==
      FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256 ||
    parsed.sourceIdentities.applicationsSnapshotId !==
      FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT
  ) {
    return { status: "error", reason: "Real-data forecast release source identity mismatch" };
  }
  if (parsed.catalog.measuredDemandSourceId !== FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256) {
    return {
      status: "error",
      reason: "Real-data forecast release catalog aggregate identity mismatch",
    };
  }

  return {
    status: "ok",
    catalog: projectCatalogFromRealDataRelease(parsed),
    candidateSha256: fileSha,
    mode: "production-real-data",
  };
}

function acceptRealDataV2ReleaseBytes(rawRelease: Buffer): LoadForecastCatalogResult {
  const fileSha = sha256Hex(rawRelease);
  if (fileSha !== FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_EXPECTED_SHA256) {
    return {
      status: "error",
      reason: "Real-data-v2 forecast release artifact SHA-256 mismatch",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawRelease.toString("utf8")) as unknown;
  } catch {
    return { status: "error", reason: "Real-data-v2 forecast release artifact malformed" };
  }

  if (!isForecastRealDataV2ReleaseArtifact(parsed)) {
    return { status: "error", reason: "Real-data-v2 forecast release artifact malformed" };
  }
  if (
    parsed.observationCoverage.sourceEvaluatedAggregateSha256 !==
      FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256 ||
    parsed.sourceIdentities.applicationsSnapshotId !==
      FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT ||
    parsed.catalog.snapshotDate !== FORECAST_REAL_DATA_V2_SNAPSHOT_DATE ||
    parsed.catalog.activednsSnapshotDate !== FORECAST_REAL_DATA_V2_SNAPSHOT_DATE
  ) {
    return {
      status: "error",
      reason: "Real-data-v2 forecast release source identity mismatch",
    };
  }
  if (
    parsed.catalog.measuredDemandSourceId !==
      parsed.sourceIdentities.activednsAggregateSha256 ||
    parsed.sourceIdentities.activednsAggregateSha256 !==
      parsed.observationCoverage.derivedMeasuredFixtureSha256
  ) {
    return {
      status: "error",
      reason: "Real-data-v2 forecast release catalog aggregate identity mismatch",
    };
  }

  return {
    status: "ok",
    catalog: projectCatalogFromRealDataV2Release(parsed),
    candidateSha256: fileSha,
    mode: "production-real-data",
  };
}

async function loadLocalPreviewCatalog(cwd: string): Promise<LoadForecastCatalogResult> {
  const candidatePath = path.resolve(cwd, FORECAST_PUBLICATION_CANDIDATE_RELATIVE_PATH);

  let rawCandidate: Buffer | null = null;
  try {
    rawCandidate = await readFile(candidatePath);
  } catch (err) {
    if (!isMissingFileError(err)) {
      return {
        status: "error",
        reason: err instanceof Error ? err.message : String(err),
      };
    }
  }

  if (rawCandidate) {
    return acceptCandidateBytes(rawCandidate);
  }

  try {
    const built = await buildAndOptionallyWritePublicationCandidate({ cwd, write: false });
    if (built.sha256 !== FORECAST_PUBLICATION_CANDIDATE_EXPECTED_SHA256) {
      return {
        status: "error",
        reason: "Derived publication candidate SHA-256 mismatch",
      };
    }
    return {
      status: "ok",
      catalog: projectForecastCatalogView(built.candidate),
      candidateSha256: built.sha256,
      mode: "local-preview",
    };
  } catch (err) {
    return {
      status: "error",
      reason: err instanceof Error ? err.message : String(err),
    };
  }
}

async function loadProductionReleaseCatalog(
  cwd: string,
  env: NodeJS.ProcessEnv,
): Promise<LoadForecastCatalogResult> {
  const { selector, absolutePath: artifactPath } =
    resolveForecastPublicationArtifactPathForSelector(cwd, env);
  let raw: Buffer;
  try {
    raw = await readFile(artifactPath);
  } catch (err) {
    if (isMissingFileError(err)) {
      return {
        status: "error",
        reason:
          selector === "real-data-v2"
            ? "Real-data-v2 forecast release artifact missing"
            : selector === "real-data-v1"
              ? "Real-data forecast release artifact missing"
              : "Forecast release artifact missing",
      };
    }
    return {
      status: "error",
      reason: err instanceof Error ? err.message : String(err),
    };
  }
  if (selector === "real-data-v2") {
    return acceptRealDataV2ReleaseBytes(raw);
  }
  if (selector === "real-data-v1") {
    return acceptRealDataReleaseBytes(raw);
  }
  return acceptV1ReleaseBytes(raw);
}

/**
 * Immutable November real-data-v1 archive used by Legacy Forecast routes
 * and by primary Modern/Historic/Blend when real-data-v2 is selected.
 * Never substitutes December measured evidence into Legacy model views.
 */
export async function loadForecastLegacyArchiveCatalog(options?: {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
}): Promise<LoadForecastCatalogResult> {
  const env = options?.env ?? process.env;
  const cwd = options?.cwd ?? process.cwd();

  if (isForecastLocalPreviewEnabled(env)) {
    return loadForecastCatalog({ cwd, env });
  }
  if (!isForecastPublicationEnabled(env)) {
    return { status: "disabled" };
  }

  // The archive is special only when December is selected. Other selectors
  // keep the catalog their Legacy routes used before the December release.
  if (parseForecastPublicationReleaseSelector(env) !== "real-data-v2") {
    return loadForecastCatalog({ cwd, env });
  }

  const artifactPath = path.resolve(cwd, FORECAST_REAL_DATA_RELEASE_PRODUCTION_RELATIVE_PATH);
  let raw: Buffer;
  try {
    raw = await readFile(artifactPath);
  } catch (err) {
    if (isMissingFileError(err)) {
      return {
        status: "error",
        reason: "Legacy November real-data-v1 archive artifact missing",
      };
    }
    return {
      status: "error",
      reason: err instanceof Error ? err.message : String(err),
    };
  }
  return acceptRealDataReleaseBytes(raw);
}

/**
 * Real-data SCD forecast (RIH-FCAST-DATA-01).
 * Default-on for local preview when SCD applications + ActiveDNS aggregate are present.
 * Never used by the production release path (publication gate unchanged).
 * Set RIH_FORECAST_REAL_DATA=0 to force the SHA-pinned unpublished candidate.
 */
export function isForecastRealDataEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env.RIH_FORECAST_REAL_DATA;
  if (raw === "0" || raw === "false") return false;
  if (raw === "1" || raw === "true") return true;
  // Default: prefer real-data whenever local preview is active.
  return isForecastLocalPreviewEnabled(env);
}

export async function loadForecastCatalog(options?: {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
}): Promise<LoadForecastCatalogResult> {
  const env = options?.env ?? process.env;
  const cwd = options?.cwd ?? process.cwd();

  // Local development preview takes precedence when both are set, so Builder
  // workflows keep using unpublished / real-data sources without a release install.
  // Production publication path remains SHA-pinned and is never overwritten here.
  if (isForecastLocalPreviewEnabled(env)) {
    if (isForecastRealDataEnabled(env)) {
      const { loadForecastRealDataCatalog } = await import("@/lib/forecast-real-data-server");
      const real = await loadForecastRealDataCatalog({ cwd });
      if (real.status === "ok") {
        return {
          status: "ok",
          catalog: real.catalog,
          candidateSha256: real.catalog.measuredDemandSourceId,
          mode: "real-data",
        };
      }
      // Do not silently substitute the SHA-pinned example/candidate catalog.
      return {
        status: "error",
        reason: `Real-data forecast unavailable: ${real.reason}`,
      };
    }
    return loadLocalPreviewCatalog(cwd);
  }

  if (isForecastPublicationEnabled(env)) {
    const selector = parseForecastPublicationReleaseSelector(env);
    // real-data-v2 + non-V2 primary: serve November archive on /forecast to
    // avoid mixed-snapshot Modern/Historic/Blend evidence.
    if (selector === "real-data-v2" && !isForecastPrimaryAdjustedV2(env)) {
      return loadForecastLegacyArchiveCatalog({ cwd, env });
    }
    return loadProductionReleaseCatalog(cwd, env);
  }

  return { status: "disabled" };
}
