/**
 * Build the immutable real-data production release artifact + manifest.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  FORECAST_HISTORIC_COHORT_KIND,
  loadHistoricYearFourCohort,
} from "../src/lib/forecast-historic-cohort";
import { loadForecastRealDataCatalog } from "../src/lib/forecast-real-data-server";
import {
  FORECAST_REAL_DATA_RELEASE_ARTIFACT_FILENAME,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_MANIFEST_FILENAME,
  FORECAST_REAL_DATA_RELEASE_STAGING_RELATIVE_DIR,
  buildForecastRealDataReleaseArtifact,
  buildForecastRealDataReleaseManifest,
  sha256Hex,
  stableStringifyForecastRealDataRelease,
  summarizeRealDataReleaseCoverage,
} from "../src/lib/forecast-real-data-release";

async function main() {
  const cwd = process.cwd();
  // Pin to the accepted DATA catalog baseline unless an operator override is supplied.
  const sourceCommit =
    process.env.SOURCE_COMMIT?.trim() ||
    "39f076cb63e9cc7a1341d5561125a32289c62357";
  const generatedAt =
    process.env.GENERATED_AT?.trim() || "2026-11-30T13:00:00.000Z";

  const loaded = await loadForecastRealDataCatalog({ cwd });
  if (loaded.status !== "ok") {
    throw new Error(`Cannot build real-data release: ${loaded.reason}`);
  }
  const cohort = await loadHistoricYearFourCohort(cwd);
  if (!cohort || cohort.kind !== FORECAST_HISTORIC_COHORT_KIND) {
    throw new Error("Historic GA-anchored cohort v2 missing");
  }

  const coverage = summarizeRealDataReleaseCoverage(loaded.catalog);
  const release = buildForecastRealDataReleaseArtifact({
    catalog: loaded.catalog,
    sourceCommit,
    generatedAt,
    applicationsSnapshotId: loaded.catalog.applicationCoverage.snapshotId,
    contentionSnapshotId: FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT,
    activednsAggregateSha256: loaded.catalog.measuredDemandSourceId,
    historicCohortKind: cohort.kind,
    historicCohortSize: cohort.summary.includedCount,
  });

  if (release.sourceIdentities.applicationsSnapshotId !== FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT) {
    throw new Error(
      `Unexpected applications snapshot ${release.sourceIdentities.applicationsSnapshotId}`,
    );
  }

  const serialized = stableStringifyForecastRealDataRelease(release);
  const sha256 = sha256Hex(serialized);
  const manifest = buildForecastRealDataReleaseManifest({
    sourceCommit,
    generatedAt: release.generatedAt,
    releaseArtifactSha256: sha256,
    sourceIdentities: release.sourceIdentities,
    modelCoverage: coverage,
  });

  const stagingDir = path.resolve(cwd, FORECAST_REAL_DATA_RELEASE_STAGING_RELATIVE_DIR);
  await mkdir(stagingDir, { recursive: true });
  const artifactPath = path.join(stagingDir, FORECAST_REAL_DATA_RELEASE_ARTIFACT_FILENAME);
  const manifestPath = path.join(stagingDir, FORECAST_REAL_DATA_RELEASE_MANIFEST_FILENAME);
  await writeFile(artifactPath, serialized, "utf8");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  console.log(
    JSON.stringify(
      {
        artifactPath,
        manifestPath,
        sha256,
        sourceCommit,
        coverage,
        modelAvailability: loaded.catalog.modelAvailability,
        ace: loaded.catalog.strings.find((s) => s.stringLabel === "ace")?.models,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
