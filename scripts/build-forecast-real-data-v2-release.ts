/**
 * RIH-FCAST-DATA-04 — Build staged real-data-v2 release from DATA-03 aggregate
 * overlaid onto the immutable November publication catalog.
 *
 * Fixed inputs for reproducibility:
 *   SOURCE_COMMIT (default: current DATA-04 branch tip intent / main baseline)
 *   GENERATED_AT=2026-12-09T00:00:00.000Z
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildAdjustedDemandV2Catalog } from "../src/lib/forecast-adjusted-demand-v2";
import {
  FORECAST_HISTORIC_COHORT_KIND,
  loadHistoricYearFourCohort,
} from "../src/lib/forecast-historic-cohort";
import {
  FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT,
  FORECAST_REAL_DATA_RELEASE_PRODUCTION_RELATIVE_PATH,
  isForecastRealDataReleaseArtifact,
  projectCatalogFromRealDataRelease,
  summarizeRealDataReleaseCoverage,
} from "../src/lib/forecast-real-data-release";
import {
  FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_RELATIVE_PATH,
  FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_PIN_RELATIVE_PATH,
  FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS,
  FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_FILENAME,
  FORECAST_REAL_DATA_V2_RELEASE_MANIFEST_FILENAME,
  FORECAST_REAL_DATA_V2_RELEASE_STAGING_RELATIVE_DIR,
  FORECAST_REAL_DATA_V2_SOURCE_COVERAGE_DISCLOSURE,
  FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256,
  FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS,
  FORECAST_REAL_DATA_V2_OVERALL_SOURCE_DOMAINS,
  buildCompactMeasuredDemandFixture,
  buildForecastRealDataV2ReleaseArtifact,
  buildForecastRealDataV2ReleaseManifest,
  contentHashHex,
  hashForecastRealDataV2Release,
  projectDecemberMeasuredOntoNovemberCatalog,
  serializeForecastRealDataV2Release,
  stableStringifyCompactMeasuredFixture,
} from "../src/lib/forecast-real-data-v2-release";
import { sha256Hex } from "../src/lib/forecast-real-data-release";

const EVALUATED_AGGREGATE_RELATIVE =
  ".data/suffix-demand/activedns-data-03/rih-fcast-data-03-2026-12-07-demand-panel-com-aggregate.json";

async function main() {
  const cwd = process.cwd();
  const sourceCommit =
    process.env.SOURCE_COMMIT?.trim() ||
    "2f778b44540e889c75a0e337b67426406c72790a";
  const generatedAt =
    process.env.GENERATED_AT?.trim() || "2026-12-09T00:00:00.000Z";

  const evaluatedRaw = await readFile(path.resolve(cwd, EVALUATED_AGGREGATE_RELATIVE));
  const evaluatedSha = contentHashHex(evaluatedRaw);
  if (evaluatedSha !== FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256) {
    throw new Error(
      `DATA-03 aggregate SHA mismatch: expected ${FORECAST_REAL_DATA_V2_SOURCE_EVALUATED_AGGREGATE_SHA256}, got ${evaluatedSha}`,
    );
  }
  const evaluated = JSON.parse(evaluatedRaw.toString("utf8")) as {
    files: Array<{ headerOk?: boolean; sha256Match?: boolean }>;
    strings: Array<{ stringLabel: string; domainCount: number }>;
    snapshotDate?: string;
  };
  if (!evaluated.files?.every((f) => f.headerOk && f.sha256Match)) {
    throw new Error("DATA-03 aggregate file verification records are not all passing");
  }
  if (evaluated.strings.length !== 1166) {
    throw new Error(`Expected 1166 measured labels, got ${evaluated.strings.length}`);
  }

  const compact = buildCompactMeasuredDemandFixture({
    evaluatedAggregate: evaluated,
    sourceEvaluatedAggregateSha256: evaluatedSha,
  });
  const compactSerialized = stableStringifyCompactMeasuredFixture(compact);
  const compactSha = sha256Hex(compactSerialized);

  // Equivalence: every label/count matches evaluated aggregate.
  const evaluatedMap = new Map(
    evaluated.strings.map((s) => [s.stringLabel, s.domainCount] as const),
  );
  for (const row of compact.strings) {
    if (evaluatedMap.get(row.stringLabel) !== row.domainCount) {
      throw new Error(`Compact fixture mismatch for ${row.stringLabel}`);
    }
  }
  if (compact.strings.length !== evaluatedMap.size) {
    throw new Error("Compact fixture label count mismatch");
  }

  const novemberRaw = await readFile(
    path.resolve(cwd, FORECAST_REAL_DATA_RELEASE_PRODUCTION_RELATIVE_PATH),
  );
  const novemberSha = contentHashHex(novemberRaw);
  if (novemberSha !== FORECAST_REAL_DATA_RELEASE_ARTIFACT_EXPECTED_SHA256) {
    throw new Error("November publication artifact SHA mismatch");
  }
  const novemberRelease = JSON.parse(novemberRaw.toString("utf8")) as unknown;
  if (!isForecastRealDataReleaseArtifact(novemberRelease)) {
    throw new Error("November publication artifact malformed");
  }
  if (
    novemberRelease.sourceIdentities.activednsAggregateSha256 !==
    FORECAST_REAL_DATA_RELEASE_EXPECTED_AGGREGATE_SHA256
  ) {
    throw new Error("November aggregate identity mismatch");
  }
  const novemberCatalog = projectCatalogFromRealDataRelease(novemberRelease);

  const measuredByLabel = new Map(
    compact.strings.map((s) => [s.stringLabel, s.domainCount] as const),
  );
  const observationCoverage = {
    panelDeclaredDomains: FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS,
    priorPanelDeclaredDomains: FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS,
    panelDeclaredPctChange:
      (FORECAST_REAL_DATA_V2_PANEL_DECLARED_DOMAINS -
        FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS) /
      FORECAST_REAL_DATA_V1_PANEL_DECLARED_DOMAINS,
    overallSourceDomains: FORECAST_REAL_DATA_V2_OVERALL_SOURCE_DOMAINS,
    disclosure: FORECAST_REAL_DATA_V2_SOURCE_COVERAGE_DISCLOSURE,
    sourceEvaluatedAggregateSha256: evaluatedSha,
    derivedMeasuredFixtureSha256: compactSha,
  };

  const decemberCatalog = projectDecemberMeasuredOntoNovemberCatalog({
    novemberCatalog,
    measuredByLabel,
    measuredDemandSourceId: compactSha,
    observationCoverage,
  });

  const cohort = await loadHistoricYearFourCohort(cwd);
  if (!cohort || cohort.kind !== FORECAST_HISTORIC_COHORT_KIND) {
    throw new Error("Historic GA-anchored cohort v2 missing");
  }

  const coverage = summarizeRealDataReleaseCoverage(decemberCatalog);
  const v2 = buildAdjustedDemandV2Catalog(decemberCatalog);
  if (coverage.selectedCurrentStringCount !== 1126) {
    throw new Error(`Expected 1126 selected/current, got ${coverage.selectedCurrentStringCount}`);
  }
  if (v2.summary.estimatedStringCount !== 792) {
    throw new Error(`Expected 792 Adjusted V2 estimates, got ${v2.summary.estimatedStringCount}`);
  }

  // Numerical regression gates from DATA-03.
  const expectedMiddle: Record<string, number> = {
    hub: 46462,
    lab: 45005,
    ion: 39438,
    ent: 16157,
    age: 9096,
    indigenous: 38,
    therapy: 19067,
    wellness: 17605,
    coaching: 15463,
    corp: 18826,
    sign: 7406,
    any: 37702,
    way: 21085,
    ish: 16326,
  };
  for (const [label, mid] of Object.entries(expectedMiddle)) {
    const row = v2.strings.find((s) => s.stringLabel === label);
    if (!row?.estimatedDum || row.estimatedDum.middle !== mid) {
      throw new Error(
        `Regression fail ${label}: expected middle ${mid}, got ${row?.estimatedDum?.middle}`,
      );
    }
  }

  // Legacy Modern frozen check (.ace) — Low/Middle/High band fields.
  const ace = decemberCatalog.strings.find((s) => s.stringLabel === "ace");
  const aceModern = ace?.models.modern.scenarios;
  if (
    !aceModern ||
    aceModern.low !== 240225 ||
    aceModern.middle !== 649196 ||
    aceModern.high !== 1614872
  ) {
    throw new Error("Frozen November .ace Modern scenarios were altered");
  }

  const release = buildForecastRealDataV2ReleaseArtifact({
    catalog: decemberCatalog,
    sourceCommit,
    generatedAt,
    applicationsSnapshotId: FORECAST_REAL_DATA_RELEASE_EXPECTED_APPLICATIONS_SNAPSHOT,
    contentionSnapshotId: FORECAST_REAL_DATA_RELEASE_EXPECTED_CONTENTION_SNAPSHOT,
    activednsAggregateSha256: compactSha,
    historicCohortKind: cohort.kind,
    historicCohortSize: cohort.summary.includedCount,
    observationCoverage,
  });

  const releaseSerialized = serializeForecastRealDataV2Release(release);
  const releaseSha = hashForecastRealDataV2Release(release);
  const manifest = buildForecastRealDataV2ReleaseManifest({
    sourceCommit,
    generatedAt,
    releaseArtifactSha256: releaseSha,
    sourceIdentities: release.sourceIdentities,
    observationCoverage,
    modelCoverage: {
      ...coverage,
      adjustedV2EstimatedStringCount: v2.summary.estimatedStringCount,
    },
    panelTlds: decemberCatalog.referencePanelTlds,
  });

  const stagingDir = path.resolve(cwd, FORECAST_REAL_DATA_V2_RELEASE_STAGING_RELATIVE_DIR);
  await mkdir(stagingDir, { recursive: true });
  await writeFile(
    path.join(stagingDir, FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_FILENAME),
    releaseSerialized,
    "utf8",
  );
  await writeFile(
    path.join(stagingDir, FORECAST_REAL_DATA_V2_RELEASE_MANIFEST_FILENAME),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  const fixtureDir = path.resolve(cwd, "src/lib/fixtures/forecast-real-data-04");
  await mkdir(fixtureDir, { recursive: true });
  await writeFile(
    path.resolve(cwd, FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_RELATIVE_PATH),
    compactSerialized,
    "utf8",
  );
  await writeFile(
    path.resolve(cwd, FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_PIN_RELATIVE_PATH),
    `${JSON.stringify(
      {
        relativePath: FORECAST_REAL_DATA_V2_MEASURED_FIXTURE_RELATIVE_PATH,
        sha256: compactSha,
        snapshotDate: "2026-12-07",
        referencePanelTlds: compact.referencePanelTlds,
        stringCount: compact.strings.length,
        sourceEvaluatedAggregateSha256: evaluatedSha,
        manifestId: compact.manifestId,
        acceptedAt: generatedAt,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  await writeFile(
    path.join(fixtureDir, FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_FILENAME),
    releaseSerialized,
    "utf8",
  );
  await writeFile(
    path.join(fixtureDir, FORECAST_REAL_DATA_V2_RELEASE_MANIFEST_FILENAME),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  // Second-pass reproducibility check from written bytes.
  const reread = await readFile(
    path.join(stagingDir, FORECAST_REAL_DATA_V2_RELEASE_ARTIFACT_FILENAME),
  );
  if (contentHashHex(reread) !== releaseSha) {
    throw new Error("Re-read staging artifact SHA mismatch");
  }

  console.log(
    JSON.stringify(
      {
        compactSha,
        releaseSha,
        evaluatedSha,
        sourceCommit,
        generatedAt,
        coverage,
        adjustedEstimated: v2.summary.estimatedStringCount,
        hubMiddle: v2.strings.find((s) => s.stringLabel === "hub")?.estimatedDum?.middle,
        stagingDir,
        fixtureDir,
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
