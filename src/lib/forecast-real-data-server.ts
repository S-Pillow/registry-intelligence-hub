/**
 * Server-only loader for RIH-FCAST-DATA real-data forecast catalog.
 * Reads SCD applications + pinned ActiveDNS aggregate + historic Y≈4 cohort.
 * Never writes or overwrites the production forecast release artifact.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  calibrateModernFactorsFromCohort,
  historicBenchmarkFromCohort,
  loadHistoricYearFourCohort,
} from "@/lib/forecast-historic-cohort";
import {
  buildForecastRealDataCatalog,
  measuredMapFromAggregateStrings,
  unavailableHistoricMrrLookup,
  type ForecastRealDataCatalogView,
  type HistoricMrrLookup,
} from "@/lib/forecast-real-data";
import { BROWSER_V2_ARTIFACT_RELATIVE_PATH } from "@/lib/registry-browser-v2-delivery";
import {
  isBrowserApplicationPayloadDocumentV2,
  type RegistryApplicationsDocumentV2,
} from "@/lib/registry-applications-document-v2";
import { buildForecastUnits } from "@/lib/registration-forecast";
import { loadCurrentPublicationPointer, loadPublicationIndex, loadTldShard } from "@/market-baseline-publication/load";

/** Committed DATA-02 measured demand fixture (preferred for review builds). */
export const FORECAST_ACTIVEDNS_AGGREGATE_RELATIVE_PATH =
  "src/lib/fixtures/forecast-real-data-02/measured-demand-panel-com.json";

export const FORECAST_ACTIVEDNS_AGGREGATE_PIN_RELATIVE_PATH =
  "src/lib/fixtures/forecast-real-data-02/measured-demand-panel-com.pin.json";

export type LoadForecastRealDataResult =
  | { status: "ok"; catalog: ForecastRealDataCatalogView }
  | { status: "unavailable"; reason: string };

type AggregatePin = {
  relativePath: string;
  sha256: string;
  snapshotDate?: string;
  referencePanelTlds?: string[];
  manifestId?: string;
};

type AggregateDoc = {
  snapshotDate?: string;
  sourceName?: string;
  sourceUrl?: string;
  attribution?: string;
  referencePanelTlds?: string[];
  manifestId?: string;
  strings?: Array<{ stringLabel: string; domainCount: number }>;
};

function sha256Hex(buf: Buffer | string): string {
  return createHash("sha256").update(buf).digest("hex");
}

function isMissingFileError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as NodeJS.ErrnoException).code === "ENOENT"
  );
}

async function loadApplicationsDocument(cwd: string): Promise<RegistryApplicationsDocumentV2> {
  const absolute = path.resolve(cwd, BROWSER_V2_ARTIFACT_RELATIVE_PATH);
  const raw = await readFile(absolute);
  const parsed = JSON.parse(raw.toString("utf8")) as unknown;
  if (!isBrowserApplicationPayloadDocumentV2(parsed)) {
    throw new Error("Applications browser payload is not registry-browser-applications/2.0.0");
  }
  return parsed;
}

async function loadAggregatePin(cwd: string): Promise<AggregatePin | null> {
  try {
    const raw = await readFile(path.resolve(cwd, FORECAST_ACTIVEDNS_AGGREGATE_PIN_RELATIVE_PATH), "utf8");
    const pin = JSON.parse(raw) as AggregatePin;
    if (!pin?.relativePath || !/^[a-f0-9]{64}$/i.test(pin.sha256 ?? "")) return null;
    return pin;
  } catch {
    return null;
  }
}

async function loadActiveDnsAggregate(
  cwd: string,
): Promise<{ doc: AggregateDoc; sha256: string; absolutePath: string }> {
  const pin = await loadAggregatePin(cwd);
  if (!pin) {
    throw new Error(
      `ActiveDNS aggregate pin missing at ${FORECAST_ACTIVEDNS_AGGREGATE_PIN_RELATIVE_PATH}`,
    );
  }
  const absolutePath = path.resolve(cwd, pin.relativePath);
  const raw = await readFile(absolutePath);
  const sha256 = sha256Hex(raw);
  if (sha256 !== pin.sha256.toLowerCase()) {
    throw new Error(
      `ActiveDNS aggregate SHA-256 mismatch (expected ${pin.sha256}, got ${sha256})`,
    );
  }
  const doc = JSON.parse(raw.toString("utf8")) as AggregateDoc;
  if (!Array.isArray(doc.strings)) {
    throw new Error("ActiveDNS aggregate missing strings[]");
  }
  if (pin.manifestId && doc.manifestId && pin.manifestId !== doc.manifestId) {
    throw new Error(
      `ActiveDNS aggregate manifestId mismatch (pin ${pin.manifestId}, file ${doc.manifestId})`,
    );
  }
  return { doc, sha256, absolutePath };
}

export async function loadHistoricMrrLookup(cwd: string): Promise<HistoricMrrLookup> {
  const cohort = await loadHistoricYearFourCohort(cwd);
  const benchmark = cohort ? historicBenchmarkFromCohort(cohort) : null;

  let sourceReportingPeriod = "unknown";
  let asOfDate = "unknown";
  try {
    const pointer = await loadCurrentPublicationPointer(cwd);
    if (pointer) {
      const index = await loadPublicationIndex(pointer.publicationContentSha256, cwd);
      sourceReportingPeriod =
        index.semantic.sourceReportingPeriod ??
        index.semantic.coverage.sourceReportingPeriod ??
        pointer.sourceReportingPeriod ??
        "unknown";
      asOfDate = index.asOfDate ?? pointer.asOfDate ?? "unknown";
    }
  } catch {
    // optional context only
  }

  if (cohort && benchmark) {
    const yearFourByLabel = new Map(
      cohort.included.map(
        (m) =>
          [
            m.tldAsciiLabel,
            {
              totalDomains: m.totalDomains,
              reportingPeriod: m.selectedReportingPeriod,
              method: m.method,
            },
          ] as const,
      ),
    );
    return {
      sourceReportingPeriod,
      asOfDate,
      existingBaseByLabel: new Map(),
      yearFourByLabel,
      cohortBenchmark: {
        low: benchmark.low,
        middle: benchmark.middle,
        high: benchmark.high,
      },
      cohortSize: benchmark.cohortSize,
      cohortMethod: benchmark.method,
      historicLimitation: "",
    };
  }

  return unavailableHistoricMrrLookup({
    sourceReportingPeriod,
    asOfDate,
    limitation:
      "Historic Y≈4 cohort artifact missing or below minimum size — cohort benchmark withheld.",
  });
}

export async function attachExistingRegistryBases(options: {
  cwd: string;
  labels: readonly string[];
  historic: HistoricMrrLookup;
}): Promise<HistoricMrrLookup> {
  const { cwd, labels, historic } = options;
  try {
    const pointer = await loadCurrentPublicationPointer(cwd);
    if (!pointer) return historic;
    const index = await loadPublicationIndex(pointer.publicationContentSha256, cwd);
    const digest = new Map(
      index.semantic.tldShards.map((e) => [e.tldAsciiLabel.toLowerCase(), e] as const),
    );
    const existing = new Map(historic.existingBaseByLabel);
    const period =
      index.semantic.sourceReportingPeriod ??
      index.semantic.coverage.sourceReportingPeriod ??
      pointer.sourceReportingPeriod;

    for (const label of labels) {
      const key = label.toLowerCase();
      if (!digest.has(key) || existing.has(key)) continue;
      const shard = await loadTldShard(pointer.publicationContentSha256, key, cwd);
      const fact = shard.periods?.[period];
      if (fact?.availability === "AVAILABLE" && Number.isFinite(fact.totalDomains)) {
        existing.set(key, { totalDomains: fact.totalDomains, reportingPeriod: period });
      }
    }

    return {
      ...historic,
      existingBaseByLabel: existing,
    };
  } catch {
    return historic;
  }
}

export async function loadForecastRealDataCatalog(options?: {
  cwd?: string;
}): Promise<LoadForecastRealDataResult> {
  const cwd = options?.cwd ?? process.cwd();

  let document: RegistryApplicationsDocumentV2;
  try {
    document = await loadApplicationsDocument(cwd);
  } catch (err) {
    return {
      status: "unavailable",
      reason: err instanceof Error ? err.message : String(err),
    };
  }

  if (!document.snapshotId.includes("string-confirmation")) {
    return {
      status: "unavailable",
      reason: `Applications snapshot is not String Confirmation Day (${document.snapshotId})`,
    };
  }

  let aggregate: { doc: AggregateDoc; sha256: string };
  try {
    aggregate = await loadActiveDnsAggregate(cwd);
  } catch (err) {
    return {
      status: "unavailable",
      reason: err instanceof Error ? err.message : String(err),
    };
  }

  const measuredByLabel = measuredMapFromAggregateStrings(
    (aggregate.doc.strings ?? []).map((s) => ({
      stringLabel: s.stringLabel,
      domainCount: s.domainCount,
    })),
  );

  let historic = await loadHistoricMrrLookup(cwd);
  const unitLabels = buildForecastUnits(document).map((u) => u.stringLabel);
  historic = await attachExistingRegistryBases({ cwd, labels: unitLabels, historic });

  const cohort = await loadHistoricYearFourCohort(cwd);
  const modernCalibration = cohort
    ? calibrateModernFactorsFromCohort({ cohort, measuredByLabel })
    : {
        factors: null,
        sampleSize: 0,
        note: "Historic cohort unavailable — cannot recalibrate Modern factors for the .com-inclusive panel; legacy 0.8/1.9/3.2 factors are not applied.",
        ratios: [] as number[],
      };

  const catalog = buildForecastRealDataCatalog({
    document,
    measuredByLabel,
    measuredDemandSourceId: aggregate.sha256,
    activednsSnapshotDate: aggregate.doc.snapshotDate ?? "2026-11-07",
    referencePanelTlds: aggregate.doc.referencePanelTlds ?? [
      "net",
      "org",
      "info",
      "biz",
      "app",
      "dev",
      "com",
    ],
    sourceName: aggregate.doc.sourceName ?? "ActiveDNS",
    sourceUrl: aggregate.doc.sourceUrl ?? "https://activedns.net/",
    attribution:
      aggregate.doc.attribution ??
      "Domain list provided by ActiveDNS — https://activedns.net/. Derived aggregate suffix-demand counts only; raw lists are not redistributed.",
    historic,
    modernCalibration,
  });

  return { status: "ok", catalog };
}
